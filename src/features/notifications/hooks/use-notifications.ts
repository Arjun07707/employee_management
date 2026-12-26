"use client";

import { useQuery } from "@tanstack/react-query";

import { listNotifications } from "@/features/notifications/api";
import { notificationKeys } from "@/features/notifications/query-keys";

export function useNotifications(enabled = true) {
  return useQuery({
    queryKey: notificationKeys.list(),
    queryFn: ({ signal }) => listNotifications(signal),
    enabled,
  });
}
