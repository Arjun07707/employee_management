import { describe, expect, it } from "vitest";

import {
  changeCredentialsFormSchema,
  changeCredentialsSchema,
} from "@/shared/schemas/account.schema";

describe("changeCredentialsSchema", () => {
  it("accepts a username-only change with a blank password field", () => {
    const parsed = changeCredentialsSchema.parse({
      currentPassword: "OldPass123",
      newUsername: "new.username",
      newPassword: "",
    });

    expect(parsed.newUsername).toBe("new.username");
    expect(parsed.newPassword).toBe("");
  });

  it("accepts a password-only change with a blank username field", () => {
    const parsed = changeCredentialsSchema.parse({
      currentPassword: "OldPass123",
      newUsername: "",
      newPassword: "NewPass123",
    });

    expect(parsed.newUsername).toBe("");
    expect(parsed.newPassword).toBe("NewPass123");
  });

  it("rejects a submission where both new fields are blank", () => {
    const result = changeCredentialsSchema.safeParse({
      currentPassword: "OldPass123",
      newUsername: "",
      newPassword: "",
    });

    expect(result.success).toBe(false);
  });

  it("rejects a submission with neither optional field", () => {
    const result = changeCredentialsSchema.safeParse({
      currentPassword: "OldPass123",
    });

    expect(result.success).toBe(false);
  });
});

describe("changeCredentialsFormSchema", () => {
  it("accepts a username-only form with an empty confirmation", () => {
    expect(
      changeCredentialsFormSchema.safeParse({
        currentPassword: "OldPass123",
        newUsername: "new.username",
        newPassword: "",
        confirmPassword: "",
      }).success,
    ).toBe(true);
  });

  it("rejects a mismatched password confirmation", () => {
    expect(
      changeCredentialsFormSchema.safeParse({
        currentPassword: "OldPass123",
        newUsername: "",
        newPassword: "NewPass123",
        confirmPassword: "Different123",
      }).success,
    ).toBe(false);
  });
});
