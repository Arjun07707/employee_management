import "server-only";

/** True once an account's scheduled deletion deadline has passed. */
export function isDeletionDue(
  deletionScheduledAt: Date | string | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!deletionScheduledAt) return false;
  const scheduled =
    deletionScheduledAt instanceof Date
      ? deletionScheduledAt
      : new Date(deletionScheduledAt);
  if (Number.isNaN(scheduled.getTime())) return false;
  return scheduled.getTime() <= now.getTime();
}
