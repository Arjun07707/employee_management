import type { NotificationType } from "@/shared/constants";

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  scheduledFor: string | null;
  readAt: string | null;
  createdAt: string;
}
