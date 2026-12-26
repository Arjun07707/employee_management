import { apiFetch } from "@/lib/api-client";
import type { NotificationItem } from "@/shared/types/notification";

export function listNotifications(
  signal?: AbortSignal,
): Promise<NotificationItem[]> {
  return apiFetch<NotificationItem[]>(
    "/api/me/notifications",
    signal ? { signal } : {},
  );
}
