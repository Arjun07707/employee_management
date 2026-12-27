import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { MAX_PROFILE_PICTURE_BYTES } from "@/shared/constants";
import { connectDB } from "@/server/db/connect";
import { BadRequestError, NotFoundError } from "@/server/http/errors";
import { Counter } from "@/server/models/counter.model";
import { Employee } from "@/server/models/employee.model";
import { ProfilePicture } from "@/server/models/profile-picture.model";
import { User } from "@/server/models/user.model";
import {
  createEmployee,
  deleteEmployee,
} from "@/server/services/employee.service";
import {
  getPublicProfilePicture,
  removeOwnProfilePicture,
  uploadOwnProfilePicture,
} from "@/server/services/profile-picture.service";

const PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01, 0x02, 0x03,
]);
const JPEG_BYTES = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const GIF_BYTES = Buffer.from("GIF89a\x01\x00\x01\x00", "ascii");
const WEBP_BYTES = Buffer.from("RIFF\x04\x00\x00\x00WEBPVP8 ", "ascii");

async function createEmployeeWithUser(index = 1): Promise<{
  employeeId: string;
  userId: string;
}> {
  const employee = await createEmployee({
    name: `Employee ${index}`,
    email: `picture${index}@example.com`,
    phone: `+91 98765 4321${index}`,
    department: "Engineering",
    designation: "Software Engineer",
    salary: 1_200_000,
    joiningDate: new Date("2024-01-15T00:00:00.000Z"),
    status: "active",
  });

  const user = await User.create({
    name: employee.name,
    username: `picture${index}`,
    passwordHash: "not-used-in-tests",
    role: "employee",
    employeeRef: employee.id,
    isActive: true,
    mustChangePassword: false,
  });

  return { employeeId: employee.id, userId: String(user._id) };
}

beforeAll(async () => {
  await connectDB();
  await Promise.all([
    User.syncIndexes(),
    Employee.syncIndexes(),
    ProfilePicture.syncIndexes(),
    Counter.syncIndexes(),
  ]);
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Employee.deleteMany({}),
    ProfilePicture.deleteMany({}),
    Counter.deleteOne({ _id: "employee" }),
  ]);
});

describe("profile picture service", () => {
  it("saves a picture and exposes it publicly by employee code", async () => {
    const { employeeId, userId } = await createEmployeeWithUser();

    const before = await import("@/server/services/employee.service").then(
      (service) => service.getEmployeeById(employeeId),
    );
    expect(before.profilePictureUrl).toBeNull();
    expect(before.profilePictureUpdatedAt).toBeNull();

    const updated = await uploadOwnProfilePicture(userId, {
      data: PNG_BYTES,
      contentType: "image/png",
    });

    expect(updated.profilePictureUrl).toMatch(
      /^\/api\/public\/profile-pictures\/EMP-0001\?v=[0-9a-f-]+$/,
    );
    expect(updated.profilePictureUpdatedAt).not.toBeNull();

    const picture = await getPublicProfilePicture("EMP-0001");
    expect(picture.contentType).toBe("image/png");
    expect(picture.data.equals(PNG_BYTES)).toBe(true);
  });

  it("replaces an existing picture and changes its public version", async () => {
    const { userId } = await createEmployeeWithUser();

    const first = await uploadOwnProfilePicture(userId, {
      data: PNG_BYTES,
      contentType: "image/png",
    });
    const second = await uploadOwnProfilePicture(userId, {
      data: JPEG_BYTES,
      contentType: "image/jpeg",
    });

    expect(second.profilePictureUrl).not.toBe(first.profilePictureUrl);
    expect((await ProfilePicture.countDocuments({})) === 1).toBe(true);

    const picture = await getPublicProfilePicture("EMP-0001");
    expect(picture.contentType).toBe("image/jpeg");
    expect(picture.data.equals(JPEG_BYTES)).toBe(true);
  });

  it("accepts GIF and WebP uploads", async () => {
    const { userId } = await createEmployeeWithUser();

    const gif = await uploadOwnProfilePicture(userId, {
      data: GIF_BYTES,
      contentType: "image/gif",
    });
    expect(gif.profilePictureUrl).not.toBeNull();
    expect((await getPublicProfilePicture("EMP-0001")).contentType).toBe(
      "image/gif",
    );

    await uploadOwnProfilePicture(userId, {
      data: WEBP_BYTES,
      contentType: "image/webp",
    });
    expect((await getPublicProfilePicture("EMP-0001")).contentType).toBe(
      "image/webp",
    );
  });

  it("rejects empty, oversized, unsupported and mismatched files", async () => {
    const { userId } = await createEmployeeWithUser();

    const cases = [
      { data: Buffer.alloc(0), contentType: "image/png" },
      {
        data: Buffer.alloc(MAX_PROFILE_PICTURE_BYTES + 1),
        contentType: "image/png",
      },
      { data: PNG_BYTES, contentType: "image/svg+xml" },
      { data: PNG_BYTES, contentType: "image/jpeg" },
      { data: Buffer.from("not an image"), contentType: "image/png" },
    ];

    for (const input of cases) {
      try {
        await uploadOwnProfilePicture(userId, input);
        throw new Error("Expected a BadRequestError");
      } catch (error) {
        expect(error).toBeInstanceOf(BadRequestError);
        expect((error as BadRequestError).errors?.[0]?.field).toBe("file");
      }
    }

    await expect(getPublicProfilePicture("EMP-0001")).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it("requires a linked, non-deleted employee record", async () => {
    const admin = await User.create({
      name: "Administrator",
      username: "admin",
      passwordHash: "not-used-in-tests",
      role: "admin",
      employeeRef: null,
      isActive: true,
      mustChangePassword: false,
    });

    await expect(
      uploadOwnProfilePicture(String(admin._id), {
        data: PNG_BYTES,
        contentType: "image/png",
      }),
    ).rejects.toBeInstanceOf(NotFoundError);

    const { employeeId, userId } = await createEmployeeWithUser();
    await uploadOwnProfilePicture(userId, {
      data: PNG_BYTES,
      contentType: "image/png",
    });

    await deleteEmployee(employeeId);

    await expect(getPublicProfilePicture("EMP-0001")).rejects.toBeInstanceOf(
      NotFoundError,
    );
    await expect(
      uploadOwnProfilePicture(userId, {
        data: PNG_BYTES,
        contentType: "image/png",
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("removes the picture and its public link", async () => {
    const { userId } = await createEmployeeWithUser();
    await uploadOwnProfilePicture(userId, {
      data: PNG_BYTES,
      contentType: "image/png",
    });

    const removed = await removeOwnProfilePicture(userId);
    expect(removed.profilePictureUrl).toBeNull();
    expect(removed.profilePictureUpdatedAt).toBeNull();
    expect(await ProfilePicture.countDocuments({})).toBe(0);
    await expect(getPublicProfilePicture("EMP-0001")).rejects.toBeInstanceOf(
      NotFoundError,
    );

    const removedAgain = await removeOwnProfilePicture(userId);
    expect(removedAgain.profilePictureUrl).toBeNull();
  });

  it("returns not found for an unknown employee code", async () => {
    await expect(getPublicProfilePicture("EMP-9999")).rejects.toBeInstanceOf(
      NotFoundError,
    );
    await expect(getPublicProfilePicture("")).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });
});
