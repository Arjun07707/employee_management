import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { connectDB } from "@/server/db/connect";
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from "@/server/http/errors";
import { Counter } from "@/server/models/counter.model";
import { Employee } from "@/server/models/employee.model";
import { Leave } from "@/server/models/leave.model";
import { User } from "@/server/models/user.model";
import { createAccountForEmployee } from "@/server/services/account.service";
import {
  createEmployee,
  getOwnProfile,
} from "@/server/services/employee.service";
import {
  applyForLeave,
  listLeaves,
  listOwnLeaves,
  reviewLeave,
} from "@/server/services/leave.service";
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

async function createEmployeeWithLogin(
  admin: SessionUserDTO,
  options: { index?: number; name?: string; username?: string } = {},
) {
  const index = options.index ?? 1;
  const employee = await createEmployee({
    name: options.name ?? `Employee ${index}`,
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
      username: options.username ?? `employee${index}`,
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
    Leave.syncIndexes(),
    Counter.syncIndexes(),
  ]);
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Employee.deleteMany({}),
    Leave.deleteMany({}),
    Counter.deleteOne({ _id: "employee" }),
  ]);
});

describe("leave service", () => {
  it("applies for leave and returns a pending request with employee details", async () => {
    const admin = await createAdmin();
    const { employee, account } = await createEmployeeWithLogin(admin, {
      name: "Priya Sharma",
    });

    const leave = await applyForLeave(account.id, {
      startDate: "2026-12-25",
      endDate: "2026-12-27",
      reason: "Family function",
    });

    expect(leave.status).toBe("pending");
    expect(leave.days).toBe(3);
    expect(leave.startDate).toBe("2026-12-25");
    expect(leave.endDate).toBe("2026-12-27");
    expect(leave.employee).toMatchObject({
      id: employee.id,
      employeeId: employee.employeeId,
      name: "Priya Sharma",
    });
    expect(leave.reviewedBy).toBeNull();
  });

  it("blocks overlapping pending or approved leaves, but not rejected ones", async () => {
    const admin = await createAdmin();
    const { account } = await createEmployeeWithLogin(admin);

    const first = await applyForLeave(account.id, {
      startDate: "2026-12-25",
      endDate: "2026-12-27",
      reason: "Family function",
    });

    await expect(
      applyForLeave(account.id, {
        startDate: "2026-12-26",
        endDate: "2026-12-28",
        reason: "Overlapping request",
      }),
    ).rejects.toBeInstanceOf(ConflictError);

    // Adjacent dates are allowed.
    await expect(
      applyForLeave(account.id, {
        startDate: "2026-12-28",
        endDate: "2026-12-29",
        reason: "After the first leave",
      }),
    ).resolves.toMatchObject({ status: "pending" });

    await reviewLeave(first.id, admin.id, {
      status: "rejected",
      reviewNote: "Not approved",
    });

    await expect(
      applyForLeave(account.id, {
        startDate: "2026-12-26",
        endDate: "2026-12-27",
        reason: "Reapply after rejection",
      }),
    ).resolves.toMatchObject({ status: "pending" });
  });

  it("lists only the employee's own leave requests", async () => {
    const admin = await createAdmin();
    const first = await createEmployeeWithLogin(admin, { index: 1 });
    const second = await createEmployeeWithLogin(admin, { index: 2 });

    await applyForLeave(first.account.id, {
      startDate: "2026-12-01",
      endDate: "2026-12-02",
      reason: "First employee leave",
    });
    await applyForLeave(second.account.id, {
      startDate: "2026-12-03",
      endDate: "2026-12-04",
      reason: "Second employee leave",
    });

    const firstLeaves = await listOwnLeaves(first.account.id);
    const secondLeaves = await listOwnLeaves(second.account.id);

    expect(firstLeaves).toHaveLength(1);
    expect(firstLeaves[0]?.reason).toBe("First employee leave");
    expect(secondLeaves).toHaveLength(1);
    expect(secondLeaves[0]?.reason).toBe("Second employee leave");
  });

  it("reviews a leave request with reviewer confirmation and note", async () => {
    const admin = await createAdmin();
    const { account } = await createEmployeeWithLogin(admin);

    const leave = await applyForLeave(account.id, {
      startDate: "2026-12-25",
      endDate: "2026-12-25",
      reason: "Personal work",
    });

    const approved = await reviewLeave(leave.id, admin.id, {
      status: "approved",
      reviewNote: "Approved",
    });

    expect(approved.status).toBe("approved");
    expect(approved.reviewedBy).toEqual({
      id: admin.id,
      name: "Administrator",
    });
    expect(approved.reviewedAt).not.toBeNull();
    expect(approved.reviewNote).toBe("Approved");

    await expect(
      reviewLeave(leave.id, admin.id, { status: "rejected" }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("filters and paginates leave requests for admin review", async () => {
    const admin = await createAdmin();
    const first = await createEmployeeWithLogin(admin, { index: 1 });
    const second = await createEmployeeWithLogin(admin, { index: 2 });

    const pending = await applyForLeave(first.account.id, {
      startDate: "2026-12-01",
      endDate: "2026-12-02",
      reason: "First leave request",
    });
    await applyForLeave(second.account.id, {
      startDate: "2026-12-03",
      endDate: "2026-12-04",
      reason: "Second leave request",
    });

    await reviewLeave(pending.id, admin.id, { status: "approved" });

    const all = await listLeaves({ page: 1, limit: 10 });
    expect(all.pagination.total).toBe(2);

    const approved = await listLeaves({
      status: "approved",
      page: 1,
      limit: 10,
    });
    expect(approved.items).toHaveLength(1);
    expect(approved.items[0]?.id).toBe(pending.id);

    const pageOne = await listLeaves({ page: 1, limit: 1 });
    expect(pageOne.items).toHaveLength(1);
    expect(pageOne.pagination).toMatchObject({
      total: 2,
      totalPages: 2,
      hasNext: true,
      hasPrev: false,
    });
  });

  it("rejects invalid ids and missing leave records", async () => {
    const admin = await createAdmin();

    await expect(
      reviewLeave("not-an-id", admin.id, { status: "approved" }),
    ).rejects.toBeInstanceOf(BadRequestError);

    await expect(
      reviewLeave("64b7f1a2c3d4e5f60718293a", admin.id, {
        status: "approved",
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("requires a linked employee record for self-service leaves", async () => {
    const admin = await createAdmin();

    await expect(listOwnLeaves(admin.id)).rejects.toBeInstanceOf(NotFoundError);
    await expect(
      applyForLeave(admin.id, {
        startDate: "2026-12-01",
        endDate: "2026-12-02",
        reason: "No employee link",
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("returns the employee's own profile including salary", async () => {
    const admin = await createAdmin();
    const { employee, account } = await createEmployeeWithLogin(admin);

    const profile = await getOwnProfile(account.id);
    expect(profile.id).toBe(employee.id);
    expect(profile.salary).toBe(1_200_000);
  });
});
