"use client";

import * as React from "react";
import { AlertTriangle, BellRing } from "lucide-react";

import { useNotifications } from "@/features/notifications/hooks/use-notifications";
import { formatDateTime } from "@/lib/format";

export function NotificationBanner({ enabled = true }: { enabled?: boolean }) {
  const { data } = useNotifications(enabled);

  if (!enabled || !data || data.length === 0) return null;

  return (
    <section
      aria-label="Notifications"
      className="mb-6 space-y-3"
      data-testid="notifications"
    >
      {data.map((notification) => {
        const isDeletion = notification.type === "account_deletion_scheduled";

        return (
          <div
            key={notification.id}
            role="alert"
            className="flex items-start gap-3 rounded-card border border-border bg-highlight-soft px-4 py-3.5 text-highlight-ink"
          >
            <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-surface">
              {isDeletion ? (
                <AlertTriangle
                  className="size-4"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              ) : (
                <BellRing
                  className="size-4"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium">{notification.title}</p>
              <p className="mt-0.5 text-sm text-foreground">
                {notification.message}
              </p>
              {notification.scheduledFor ? (
                <p className="caption mt-1 text-muted-foreground">
                  Scheduled for {formatDateTime(notification.scheduledFor)}
                </p>
              ) : null}
            </div>
          </div>
        );
      })}
    </section>
  );
}
