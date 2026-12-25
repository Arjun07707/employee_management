"use client";

import * as React from "react";
import { toast } from "sonner";

import type { LeaveReviewDecision } from "@/shared/constants";
import type { LeaveRequest } from "@/shared/types/leave";
import { useReviewLeave } from "@/features/leaves/hooks/use-review-leave";
import { ApiError } from "@/lib/api-client";
import { formatCalendarDate } from "@/lib/format";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

export interface ReviewLeaveDialogProps {
  leave: LeaveRequest | null;
  decision: LeaveReviewDecision | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReviewed?: () => void;
}

export function ReviewLeaveDialog({
  leave,
  decision,
  open,
  onOpenChange,
  onReviewed,
}: ReviewLeaveDialogProps) {
  const mutation = useReviewLeave();
  const [note, setNote] = React.useState("");

  if (!leave || !decision) return null;

  const handleOpenChange = (next: boolean) => {
    if (!next) setNote("");
    onOpenChange(next);
  };

  const approving = decision === "approved";
  const title = approving ? "Approve leave request?" : "Reject leave request?";

  const onConfirm = async () => {
    try {
      await mutation.mutateAsync({
        id: leave.id,
        input: {
          status: decision,
          reviewNote: note.trim(),
        },
      });
      setNote("");
      onReviewed?.();
      onOpenChange(false);
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Could not update the leave request. Please try again.",
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {leave.employee.name} · {formatCalendarDate(leave.startDate)} –{" "}
            {formatCalendarDate(leave.endDate)} ({leave.days}{" "}
            {leave.days === 1 ? "day" : "days"})
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="rounded-input border border-border bg-surface-2 px-3 py-2.5 text-sm text-foreground">
            <p className="caption text-muted-foreground">Reason</p>
            <p className="mt-1">{leave.reason}</p>
          </div>

          <div>
            <Label htmlFor="review-note">Note (optional)</Label>
            <Textarea
              id="review-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={
                approving
                  ? "Add a note for the employee"
                  : "Let the employee know why this was rejected"
              }
              maxLength={500}
              className="mt-1.5"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            onClick={() => handleOpenChange(false)}
            disabled={mutation.isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant={approving ? "primary" : "destructive"}
            onClick={() => void onConfirm()}
            loading={mutation.isPending}
            loadingText={approving ? "Approving" : "Rejecting"}
          >
            {approving ? "Confirm approval" : "Confirm rejection"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
