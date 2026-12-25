import { z } from "zod";

import {
  DEFAULT_PAGE_SIZE,
  LEAVE_REVIEW_DECISIONS,
  LEAVE_STATUSES,
  MAX_PAGE_SIZE,
} from "@/shared/constants";

const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Parse a date-only value (yyyy-MM-dd) or ISO timestamp to UTC midnight. */
export function parseLeaveDate(value: string): Date | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const dateOnly = DATE_ONLY_REGEX.exec(trimmed);
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const month = Number(dateOnly[2]);
    const day = Number(dateOnly[3]);
    const date = new Date(Date.UTC(year, month - 1, day));

    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      return null;
    }
    return date;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;

  return new Date(
    Date.UTC(
      parsed.getUTCFullYear(),
      parsed.getUTCMonth(),
      parsed.getUTCDate(),
    ),
  );
}

const leaveDateSchema = z
  .string()
  .trim()
  .min(1, "Date is required")
  .refine((value) => parseLeaveDate(value) !== null, {
    message: "Enter a valid date",
  });

export const leaveReasonSchema = z
  .string()
  .trim()
  .min(5, "Reason must be at least 5 characters")
  .max(500, "Reason must be at most 500 characters");

export const applyLeaveSchema = z
  .object({
    startDate: leaveDateSchema,
    endDate: leaveDateSchema,
    reason: leaveReasonSchema,
  })
  .strict()
  .superRefine((data, context) => {
    const start = parseLeaveDate(data.startDate);
    const end = parseLeaveDate(data.endDate);
    if (!start || !end) return;

    if (end.getTime() < start.getTime()) {
      context.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date cannot be before the start date",
      });
    }
  });

export const reviewLeaveSchema = z
  .object({
    status: z.enum(LEAVE_REVIEW_DECISIONS, {
      message: "Select approve or reject",
    }),
    reviewNote: z
      .string()
      .trim()
      .max(500, "Note must be at most 500 characters")
      .optional(),
  })
  .strict();

export const leaveQuerySchema = z
  .object({
    status: z.enum(LEAVE_STATUSES).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(MAX_PAGE_SIZE, `Limit cannot exceed ${MAX_PAGE_SIZE}`)
      .default(DEFAULT_PAGE_SIZE),
  })
  .strict();

export type ApplyLeaveInput = z.infer<typeof applyLeaveSchema>;
export type ReviewLeaveInput = z.infer<typeof reviewLeaveSchema>;
export type LeaveQuery = z.infer<typeof leaveQuerySchema>;
