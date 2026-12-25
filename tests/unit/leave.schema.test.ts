import { describe, expect, it } from "vitest";

import {
  applyLeaveSchema,
  leaveQuerySchema,
  parseLeaveDate,
  reviewLeaveSchema,
} from "@/shared/schemas/leave.schema";

describe("parseLeaveDate", () => {
  it("parses yyyy-MM-dd as UTC midnight", () => {
    const parsed = parseLeaveDate("2026-12-25");
    expect(parsed?.toISOString()).toBe("2026-12-25T00:00:00.000Z");
  });

  it("rejects impossible calendar dates", () => {
    expect(parseLeaveDate("2026-02-30")).toBeNull();
  });
});

describe("applyLeaveSchema", () => {
  const valid = {
    startDate: "2026-12-25",
    endDate: "2026-12-27",
    reason: "Family function",
  };

  it("accepts a valid leave application", () => {
    const parsed = applyLeaveSchema.parse(valid);
    expect(parsed).toEqual(valid);
  });

  it("accepts a single-day leave", () => {
    expect(
      applyLeaveSchema.safeParse({
        ...valid,
        endDate: valid.startDate,
      }).success,
    ).toBe(true);
  });

  it("rejects an end date before the start date", () => {
    const result = applyLeaveSchema.safeParse({
      ...valid,
      endDate: "2026-12-24",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["endDate"]);
    }
  });

  it("rejects a too-short reason", () => {
    expect(applyLeaveSchema.safeParse({ ...valid, reason: "hi" }).success).toBe(
      false,
    );
  });

  it("rejects unknown body keys", () => {
    expect(
      applyLeaveSchema.safeParse({ ...valid, status: "approved" }).success,
    ).toBe(false);
  });
});

describe("reviewLeaveSchema", () => {
  it("accepts approve and reject decisions", () => {
    expect(reviewLeaveSchema.parse({ status: "approved" }).status).toBe(
      "approved",
    );
    expect(reviewLeaveSchema.parse({ status: "rejected" }).status).toBe(
      "rejected",
    );
  });

  it("trims an empty review note", () => {
    const parsed = reviewLeaveSchema.parse({
      status: "approved",
      reviewNote: "   ",
    });
    expect(parsed.reviewNote).toBe("");
  });

  it("does not allow reviewing straight to pending", () => {
    expect(reviewLeaveSchema.safeParse({ status: "pending" }).success).toBe(
      false,
    );
  });
});

describe("leaveQuerySchema", () => {
  it("applies defaults and accepts a status filter", () => {
    expect(leaveQuerySchema.parse({ status: "pending" })).toMatchObject({
      status: "pending",
      page: 1,
      limit: 10,
    });
  });

  it("rejects unknown query params", () => {
    expect(leaveQuerySchema.safeParse({ $where: "true" }).success).toBe(false);
  });
});
