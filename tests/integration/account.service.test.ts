import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { connectDB } from "@/server/db/connect";
import { BadRequestError, NotFoundError } from "@/server/http/errors";
import { Counter } from "@/server/models/counter.model";
import { Employee } from "@/server/models/employee.model";
import { User } from "@/server/models/user.model";
import {
  adminUpdateAccount,
  changeOwnCredentials,
  createAccountForEmployee,
} from "@/server/services/account.service";
import {
  createEmployee,
  deleteEmployee,
  updateEmployee,
} from "@/server/services/employee.service";
import type { SessionUserDTO } from "@/shared/types/account";

const admin: SessionUserDTO = {
  id: "64b7f1a2c3d4e5f60718293a",
  name: "Administrator",
  username: "admin",
  role: "admin",
  mustChangePassword: false,
  employeeRef: null,
  tv: 0,
};

const TEMP_PASSWORD = "TempPass123";

async function createEmployeeWithLogin(mustChangePassword = false) {
  const employee = await createEmployee({
    name: "Priya Sharma",
    email: "priya.sharma@example.com",
    phone: "+91 98765 43210",
    department: "Engineering",
    designation: "Senior Software Engineer",
    salary: 1_850_000,
    joiningDate: new Date("2023-04-17T00:00:00.000Z"),
    status: "active",
  });

  const account = await createAccountForEmployee(
    employee.id,
    {
      username: "priya.sharma",
      password: TEMP_PASSWORD,
      mustChangePassword,
    },
    admin,
  );

  return { employee, account };
}

beforeAll(async () => {
  await connectDB();
  await Promise.all([
    User.syncIndexes(),
    Employee.syncIndexes(),
    Counter.syncIndexes(),
  ]);
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Employee.deleteMany({}),
    Counter.deleteOne({ _id: "employee" }),
  ]);
});

describe("account service", () => {
  it("requires a new password while a forced change is pending", async () => {
    const { account } = await createEmployeeWithLogin(true);

    await expect(
      changeOwnCredentials(account.id, {
        currentPassword: TEMP_PASSWORD,
        newUsername: "renamed.user",
        newPassword: "",
      }),
    ).rejects.toMatchObject({
      statusCode: 400,
      errors: [{ field: "newPassword" }],
    });

    const user = await User.findById(account.id).lean();
    expect(user?.mustChangePassword).toBe(true);
    expect(user?.username).toBe("priya.sharma");
  });

  it("changes only the username when the password field is left blank", async () => {
    const { account } = await createEmployeeWithLogin(false);

    const result = await changeOwnCredentials(account.id, {
      currentPassword: TEMP_PASSWORD,
      newUsername: "priya.s",
      newPassword: "",
    });

    expect(result.user.username).toBe("priya.s");
    expect(result.user.mustChangePassword).toBe(false);
    expect(result.user.tv).toBe(1);
  });

  it("does not allow admin edits after the employee is soft-deleted", async () => {
    const { employee, account } = await createEmployeeWithLogin(false);

    await deleteEmployee(employee.id);

    await expect(
      adminUpdateAccount(employee.id, { username: "re.enabled" }),
    ).rejects.toBeInstanceOf(NotFoundError);

    const user = await User.findById(account.id).lean();
    expect(user?.username).toBe("priya.sharma");
  });

  it("invalidates the session when an admin changes a username", async () => {
    const { employee, account } = await createEmployeeWithLogin(false);

    const updated = await adminUpdateAccount(employee.id, {
      username: "priya.new",
    });

    expect(updated.username).toBe("priya.new");

    const user = await User.findById(account.id).lean();
    expect(user?.tokenVersion).toBe(1);
  });

  it("keeps the linked login name in sync when an employee is renamed", async () => {
    const { employee, account } = await createEmployeeWithLogin(false);

    await updateEmployee(employee.id, { name: "Priya S. Sharma" });

    const user = await User.findById(account.id).lean();
    expect(user?.name).toBe("Priya S. Sharma");
  });

  it("returns a field error for an incorrect current password", async () => {
    const { account } = await createEmployeeWithLogin(false);

    await expect(
      changeOwnCredentials(account.id, {
        currentPassword: "WrongPass123",
        newPassword: "NewPass123",
      }),
    ).rejects.toBeInstanceOf(BadRequestError);
  });
});
