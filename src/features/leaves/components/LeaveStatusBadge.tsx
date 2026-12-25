import type { LeaveStatus } from "@/shared/constants";
import { LEAVE_STATUS_LABELS } from "@/lib/format";
import { cn } from "@/lib/utils";

const STATUS_CLASSES: Record<LeaveStatus, string> = {
  pending: "border-border bg-surface-2 text-foreground",
  approved: "border-border bg-highlight-soft text-highlight-ink",
  rejected: "border-border bg-transparent text-muted-foreground",
};

const DOT_CLASSES: Record<LeaveStatus, string> = {
  pending: "bg-highlight",
  approved: "bg-highlight",
  rejected: "bg-muted-foreground",
};

export function LeaveStatusBadge({ status }: { status: LeaveStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
        STATUS_CLASSES[status],
      )}
    >
      <span
        aria-hidden="true"
        className={cn("size-1.5 shrink-0 rounded-full", DOT_CLASSES[status])}
      />
      {LEAVE_STATUS_LABELS[status]}
    </span>
  );
}
