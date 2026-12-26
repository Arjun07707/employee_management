import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { connectDB } from "@/server/db/connect";
import { ForbiddenError } from "@/server/http/errors";
import { Counter } from "@/server/models/counter.model";
import { Employee } from "@/server/models/employee.model";
import { Notification } from "@/server/models/notification.model";
import { User } from "@/server/models/user.model";
import { createAccountForEmployee } from "@/server/services/account.service";
import { login } from "@/server/services/auth.service";
import {
  createEmployee,
  deleteEmployee,
} from "@/server/services/employee.service";
import { listNotificationsForUser } from "@/server/services/notification.service";
import type { SessionUserDTO } from "@/shared/types/account";

const TEMP_PASSWORD = "TempPass123";

async function createAdmin(): Promise<SessionUserDTO> {
  const admin = await User.create({
    name: "Administrator",
    username: "admin",
    passwordHash: "not-used-in-tests",
    role: "admin",
    employeeRef: null,
    isActive: true,
    mustChangePassword: false,
  });

  return {
    id: String(admin._id),
    name: admin.name,
    username: admin.username,
    role: "admin",
    mustChangePassword: false,
    employeeRef: null,
    tv: 0,
  };
}

async function createEmployeeWithLogin(admin: SessionUserDTO, index = 1) {
  const employee = await createEmployee({
    name: `Employee ${index}`,
    email: `employee${index}@example.com`,
    phone: `+91 98765 4321${index}`,
    department: "Engineering",
    designation: "Software Engineer",
    salary: 1_200_000,
    joiningDate: new Date("2024-01-15T00:00:00.000Z"),
    status: "active",
  });

  const account = await createAccountForEmployee(
    employee.id,
    {
      username: `employee${index}`,
      password: TEMP_PASSWORD,
      mustChangePassword: false,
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
    Notification.syncIndexes(),
    Counter.syncIndexes(),
  ]);
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Employee.deleteMany({}),
    Notification.deleteMany({}),
    Counter.deleteOne({ _id: "employee" }),
  ]);
});

describe("account deletion notification", () => {
  it("notifies the linked employee account when an employee is deleted", async () => {
    const admin = await createAdmin();
    const { employee, account } = await createEmployeeWithLogin(admin);

    const before = Date.now();
    await deleteEmployee(employee.id);
    const after = Date.now();

    const user = await User.findById(account.id).lean();
    expect(user?.isActive).toBe(true);
    expect(user?.tokenVersion).toBe(0);

    const scheduled = user?.deletionScheduledAt;
    expect(scheduled).toBeInstanceOf(Date);
    const expectedMin = before + 48 * 60 * 60 * 1000;
    const expectedMax = after + 48 * 60 * 60 * 1000;
    expect(scheduled!.getTime()).toBeGreaterThanOrEqual(expectedMin);
    expect(scheduled!.getTime()).toBeLessThanOrEqual(expectedMax);

    const notifications = await listNotificationsForUser(account.id);
    expect(notifications).toHaveLength(1);
    expect(notifications[0]).toMatchObject({
      type: "account_deletion_scheduled",
      title: "Account deletion scheduled",
      message: "Your account will be deleted within 48 hours.",
      scheduledFor: scheduled!.toISOString(),
    });
  });

  it("keeps only each employee's own notifications", async () => {
    const admin = await createAdmin();
    const first = await createEmployeeWithLogin(admin, 1);
    const second = await createEmployeeWithLogin(admin, 2);

    await deleteEmployee(first.employee.id);
    await deleteEmployee(second.employee.id);

    const firstNotifications = await listNotificationsForUser(first.account.id);
    const secondNotifications = await listNotificationsForUser(
      second.account.id,
    );

    expect(firstNotifications).toHaveLength(1);
    expect(secondNotifications).toHaveLength(1);
    expect(firstNotifications[0]?.id).not.toBe(secondNotifications[0]?.id);
  });

  it("allows sign-in during the grace period and blocks it after the deadline", async () => {
    const admin = await createAdmin();
    const { employee, account } = await createEmployeeWithLogin(admin);

    await deleteEmployee(employee.id);

    const loggedIn = await login({
      username: "employee1",
      password: TEMP_PASSWORD,
    });
    expect(loggedIn.user.id).toBe(account.id);

    await User.updateOne(
      { _id: account.id },
      { $set: { deletionScheduledAt: new Date(Date.now() - 1_000) } },
    );

    await expect(
      login({
        username: "employee1",
        password: TEMP_PASSWORD,
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);

    const user = await User.findById(account.id).lean();
    expect(user?.isActive).toBe(false);
  });
});
