import "server-only";

import type { NotificationType } from "@/shared/constants";
import type { NotificationItem } from "@/shared/types/notification";
import { Notification } from "@/server/models/notification.model";

interface NotificationDTOInput {
  _id: unknown;
  type: string;
  title: string;
  message: string;
  scheduledFor: Date | string | null;
  readAt: Date | string | null;
  createdAt: Date | string;
}

function toIso(value: Date | string): string {
  return value instanceof Date
    ? value.toISOString()
    : new Date(value).toISOString();
}

function toNotificationDTO(document: NotificationDTOInput): NotificationItem {
  return {
    id: String(document._id),
    type: document.type as NotificationType,
    title: document.title,
    message: document.message,
    scheduledFor: document.scheduledFor ? toIso(document.scheduledFor) : null,
    readAt: document.readAt ? toIso(document.readAt) : null,
    createdAt: toIso(document.createdAt),
  };
}

export async function createAccountDeletionNotification(
  userId: string,
  scheduledFor: Date,
  graceHours: number,
): Promise<NotificationItem> {
  const document = await Notification.create({
    user: userId,
    type: "account_deletion_scheduled",
    title: "Account deletion scheduled",
    message: `Your account will be deleted within ${graceHours} hours.`,
    scheduledFor,
    readAt: null,
  });

  return toNotificationDTO(
    document.toObject() as unknown as NotificationDTOInput,
  );
}

export async function listNotificationsForUser(
  userId: string,
): Promise<NotificationItem[]> {
  const documents = await Notification.find({ user: userId })
    .sort({ createdAt: -1, _id: -1 })
    .limit(50)
    .lean();

  return documents.map((document) =>
    toNotificationDTO(document as unknown as NotificationDTOInput),
  );
}
