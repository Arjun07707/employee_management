import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooManyRequestsError } from "@/server/http/errors";
import {
  checkLoginRateLimit,
  resetRateLimits,
} from "@/server/security/rate-limit";

describe("login rate limiter", () => {
  beforeEach(() => {
    vi.useRealTimers();
    resetRateLimits();
  });

  it("allows five attempts and blocks the sixth with a Retry-After value", () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect(() =>
        checkLoginRateLimit("127.0.0.1", "user@example.com"),
      ).not.toThrow();
    }

    try {
      checkLoginRateLimit("127.0.0.1", "user@example.com");
      throw new Error("Expected the sixth attempt to be blocked");
    } catch (error) {
      expect(error).toBeInstanceOf(TooManyRequestsError);
      expect((error as TooManyRequestsError).retryAfter).toBeGreaterThan(0);
    }
  });

  it("tracks separate accounts independently", () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      checkLoginRateLimit("127.0.0.1", "first@example.com");
    }

    expect(() =>
      checkLoginRateLimit("127.0.0.1", "second@example.com"),
    ).not.toThrow();
  });

  it("does not clear login buckets during the shorter API cleanup interval", () => {
    vi.useFakeTimers();
    const start = new Date("2026-01-01T00:00:00.000Z");
    vi.setSystemTime(start);
    resetRateLimits();

    for (let attempt = 0; attempt < 5; attempt += 1) {
      checkLoginRateLimit("127.0.0.1", "user@example.com");
    }

    // Past the 5-minute cleanup interval and the 1-minute API window, but
    // still inside the 15-minute login window.
    vi.advanceTimersByTime(6 * 60 * 1_000);

    expect(() => checkLoginRateLimit("127.0.0.1", "user@example.com")).toThrow(
      TooManyRequestsError,
    );
  });
});
