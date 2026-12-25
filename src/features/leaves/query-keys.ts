import type { LeaveQuery } from "@/shared/schemas/leave.schema";

export const meKeys = {
  all: ["me"] as const,
  profile: () => ["me", "profile"] as const,
  leaves: () => ["me", "leaves"] as const,
};

export const leaveKeys = {
  all: ["leaves"] as const,
  list: (params: Partial<LeaveQuery>) => ["leaves", "list", params] as const,
};
