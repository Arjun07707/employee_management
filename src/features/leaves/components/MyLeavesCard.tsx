"use client";

import * as React from "react";
import { CalendarDays, CheckCircle2, Clock, XCircle } from "lucide-react";

import type { LeaveRequest } from "@/shared/types/leave";
import { formatCalendarDate, formatDate } from "@/lib/format";
import { LeaveStatusBadge } from "@/features/leaves/components/LeaveStatusBadge";
import { ErrorState } from "@/components/common/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";

export interface MyLeavesCardProps {
  leaves: LeaveRequest[] | undefined;
  isPending: boolean;
  isError: boolean;
  isFetching: boolean;
  onRetry: () => void;
}

function LeaveDecision({ leave }: { leave: LeaveRequest }) {
  if (leave.status === "pending") {
    return (
      <div className="mt-3 flex items-start gap-2 rounded-input border border-border bg-surface-2 px-3 py-2.5 text-xs text-muted-foreground">
        <Clock
          className="mt-0.5 size-3.5 shrink-0"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <span>Waiting for administrator approval.</span>
      </div>
    );
  }

  const reviewedOn = leave.reviewedAt
    ? formatDate(leave.reviewedAt)
    : "recently";
  const reviewer = leave.reviewedBy?.name ?? "Administrator";

  if (leave.status === "approved") {
    return (
      <div className="mt-3 flex items-start gap-2 rounded-input border border-border bg-highlight-soft px-3 py-2.5 text-xs text-highlight-ink">
        <CheckCircle2
          className="mt-0.5 size-3.5 shrink-0"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <div>
          <p className="font-medium">
            Approved by {reviewer} on {reviewedOn}
          </p>
          {leave.reviewNote ? (
            <p className="mt-1 text-foreground/80">{leave.reviewNote}</p>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="mt-3 flex items-start gap-2 rounded-input border border-border bg-surface px-3 py-2.5 text-xs text-muted-foreground">
      <XCircle
        className="mt-0.5 size-3.5 shrink-0"
        strokeWidth={1.5}
        aria-hidden="true"
      />
      <div>
        <p className="font-medium text-foreground">
          Rejected by {reviewer} on {reviewedOn}
        </p>
        {leave.reviewNote ? <p className="mt-1">{leave.reviewNote}</p> : null}
      </div>
    </div>
  );
}

export function MyLeavesCard({
  leaves,
  isPending,
  isError,
  isFetching,
  onRetry,
}: MyLeavesCardProps) {
  return (
    <section className="rounded-card border border-border bg-surface p-5 sm:p-6 shadow-card">
      <header className="mb-5">
        <h2 className="eyebrow font-sans text-muted-foreground">
          <span className="font-mono">03</span>
          <span aria-hidden="true"> / </span>
          My leave requests
        </h2>
        <p className="caption mt-1.5 text-muted-foreground">
          Track the approval status of every application you submit.
        </p>
      </header>

      {isError ? (
        <ErrorState
          title="Could not load leaves"
          message="We could not load your leave requests. Please try again."
          onRetry={onRetry}
          retrying={isFetching}
        />
      ) : isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : !leaves || leaves.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-input border border-dashed border-border px-4 py-10 text-center">
          <CalendarDays
            className="size-8 text-muted-foreground"
            strokeWidth={1.25}
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-foreground">
            No leave applications yet
          </p>
          <p className="caption text-muted-foreground">
            Submit your first request using the form above.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {leaves.map((leave) => (
            <li
              key={leave.id}
              className="rounded-input border border-border bg-background p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {formatCalendarDate(leave.startDate)} –{" "}
                    {formatCalendarDate(leave.endDate)}
                  </p>
                  <p className="caption mt-0.5 text-muted-foreground">
                    {leave.days} {leave.days === 1 ? "day" : "days"} · Applied{" "}
                    {formatDate(leave.createdAt)}
                  </p>
                </div>
                <LeaveStatusBadge status={leave.status} />
              </div>
              <p className="mt-3 text-sm text-foreground">{leave.reason}</p>
              <LeaveDecision leave={leave} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
