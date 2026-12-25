"use client";

import * as React from "react";
import { CalendarDays } from "lucide-react";

import type { LeaveReviewDecision, LeaveStatus } from "@/shared/constants";
import type { LeaveRequest } from "@/shared/types/leave";
import {
  LEAVE_STATUS_LABELS,
  formatCalendarDate,
  formatDate,
} from "@/lib/format";
import { useLeaves } from "@/features/leaves/hooks/use-leaves";
import { LeaveStatusBadge } from "@/features/leaves/components/LeaveStatusBadge";
import { ReviewLeaveDialog } from "@/features/leaves/components/ReviewLeaveDialog";
import { Pagination } from "@/features/employees/components/Pagination";
import { PageHeader } from "@/components/layout/PageHeader";
import { ErrorState } from "@/components/common/ErrorState";
import { useSession } from "@/providers/session-provider";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type StatusFilter = "" | LeaveStatus;

export default function LeaveRequestsPage() {
  const user = useSession();
  const canReview = user.role === "admin";

  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("");
  const [page, setPage] = React.useState(1);
  const [reviewTarget, setReviewTarget] = React.useState<{
    leave: LeaveRequest;
    decision: LeaveReviewDecision;
  } | null>(null);

  const query = React.useMemo(
    () => ({
      status: statusFilter || undefined,
      page,
      limit: 10,
    }),
    [statusFilter, page],
  );

  const { data, isPending, isError, refetch, isFetching } = useLeaves(query);

  const leaves = data?.data ?? [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-5">
      <PageHeader
        title={<em>Leave requests</em>}
        description={
          canReview
            ? "Review employee leave applications and confirm approvals or rejections."
            : "View employee leave applications and their review status."
        }
        meta={
          pagination ? (
            <span className="font-mono">
              {pagination.total} request{pagination.total === 1 ? "" : "s"}
            </span>
          ) : undefined
        }
        actions={
          <div className="w-52">
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value as StatusFilter);
                setPage(1);
              }}
            >
              <SelectTrigger aria-label="Filter by status">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All statuses</SelectItem>
                <SelectItem value="pending">
                  {LEAVE_STATUS_LABELS.pending}
                </SelectItem>
                <SelectItem value="approved">
                  {LEAVE_STATUS_LABELS.approved}
                </SelectItem>
                <SelectItem value="rejected">
                  {LEAVE_STATUS_LABELS.rejected}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        }
      />

      {isError ? (
        <ErrorState
          message="We could not load the leave requests. Please try again."
          onRetry={() => void refetch()}
          retrying={isFetching}
        />
      ) : isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : leaves.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-card border border-dashed border-border bg-surface px-4 py-14 text-center">
          <CalendarDays
            className="size-10 text-muted-foreground"
            strokeWidth={1.25}
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-foreground">
            {!statusFilter
              ? "No leave requests yet"
              : `No ${statusFilter} leave requests`}
          </p>
          <p className="caption text-muted-foreground">
            Employee applications will appear here for review.
          </p>
        </div>
      ) : (
        <>
          <ul className="space-y-3">
            {leaves.map((leave) => (
              <li
                key={leave.id}
                className="rounded-card border border-border bg-surface p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-foreground">
                        {leave.employee.name}
                      </p>
                      <span className="font-mono text-xs text-muted-foreground">
                        {leave.employee.employeeId || "—"}
                      </span>
                    </div>
                    <p className="caption mt-1 text-muted-foreground">
                      {leave.employee.designation} · {leave.employee.department}
                    </p>
                  </div>
                  <LeaveStatusBadge status={leave.status} />
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
                  <div>
                    <p className="caption text-muted-foreground">Dates</p>
                    <p className="mt-1 text-sm text-foreground">
                      {formatCalendarDate(leave.startDate)} –{" "}
                      {formatCalendarDate(leave.endDate)}
                    </p>
                    <p className="caption mt-0.5 text-muted-foreground">
                      {leave.days} {leave.days === 1 ? "day" : "days"} · Applied{" "}
                      {formatDate(leave.createdAt)}
                    </p>
                  </div>
                  <div>
                    <p className="caption text-muted-foreground">Reason</p>
                    <p className="mt-1 text-sm text-foreground">
                      {leave.reason}
                    </p>
                  </div>
                </div>

                {leave.status !== "pending" && leave.reviewedAt ? (
                  <div className="mt-4 rounded-input border border-border bg-surface-2 px-3 py-2.5 text-xs">
                    <p className="font-medium text-foreground">
                      {leave.status === "approved" ? "Approved" : "Rejected"} by{" "}
                      {leave.reviewedBy?.name ?? "Administrator"} on{" "}
                      {formatDate(leave.reviewedAt)}
                    </p>
                    {leave.reviewNote ? (
                      <p className="mt-1 text-muted-foreground">
                        {leave.reviewNote}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                {canReview && leave.status === "pending" ? (
                  <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-border pt-4">
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() =>
                        setReviewTarget({ leave, decision: "rejected" })
                      }
                    >
                      Reject
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() =>
                        setReviewTarget({ leave, decision: "approved" })
                      }
                    >
                      Approve
                    </Button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>

          {pagination ? (
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              limit={pagination.limit}
              onPageChange={setPage}
            />
          ) : null}
        </>
      )}

      <ReviewLeaveDialog
        key={
          reviewTarget
            ? `${reviewTarget.leave.id}-${reviewTarget.decision}`
            : "closed"
        }
        leave={reviewTarget?.leave ?? null}
        decision={reviewTarget?.decision ?? null}
        open={Boolean(reviewTarget)}
        onOpenChange={(open) => {
          if (!open) setReviewTarget(null);
        }}
        onReviewed={() => setPage(1)}
      />
    </div>
  );
}
