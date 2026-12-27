import "server-only";

import { randomUUID } from "node:crypto";

import mongoose from "mongoose";

import {
  MAX_PROFILE_PICTURE_BYTES,
  MAX_PROFILE_PICTURE_MB,
  PROFILE_PICTURE_TYPES,
  type ProfilePictureType,
} from "@/shared/constants";
import type { Employee as EmployeeDTO } from "@/shared/types/employee";
import { BadRequestError, NotFoundError } from "@/server/http/errors";
import { Employee } from "@/server/models/employee.model";
import { ProfilePicture } from "@/server/models/profile-picture.model";
import { User } from "@/server/models/user.model";
import { toEmployeeDTO, type EmployeeDTOInput } from "@/server/utils/dto";

const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

export interface ProfilePictureUploadInput {
  data: Buffer;
  contentType: string;
}

export interface PublicProfilePicture {
  data: Buffer;
  contentType: ProfilePictureType;
  version: string;
}

function invalidFile(message: string): BadRequestError {
  return new BadRequestError(message, [{ field: "file", message }]);
}

function isAllowedType(value: string): value is ProfilePictureType {
  return (PROFILE_PICTURE_TYPES as readonly string[]).includes(value);
}

/** Detect the image type from magic bytes rather than trusting the caller. */
export function detectProfilePictureType(
  data: Buffer,
): ProfilePictureType | null {
  if (
    data.length >= 3 &&
    data[0] === 0xff &&
    data[1] === 0xd8 &&
    data[2] === 0xff
  ) {
    return "image/jpeg";
  }

  if (data.length >= PNG_SIGNATURE.length) {
    let matches = true;
    for (let index = 0; index < PNG_SIGNATURE.length; index += 1) {
      if (data[index] !== PNG_SIGNATURE[index]) {
        matches = false;
        break;
      }
    }
    if (matches) return "image/png";
  }

  if (data.length >= 6) {
    const header = data.subarray(0, 6).toString("ascii");
    if (header === "GIF87a" || header === "GIF89a") return "image/gif";
  }

  if (
    data.length >= 12 &&
    data.subarray(0, 4).toString("ascii") === "RIFF" &&
    data.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

function validateUpload(input: ProfilePictureUploadInput): {
  data: Buffer;
  contentType: ProfilePictureType;
} {
  const data = input.data;
  if (!data || data.length === 0) {
    throw invalidFile("Select an image file to upload");
  }

  if (data.length > MAX_PROFILE_PICTURE_BYTES) {
    throw invalidFile(`Image must be at most ${MAX_PROFILE_PICTURE_MB} MB`);
  }

  const declaredType = input.contentType.trim().toLowerCase();
  if (!declaredType || !isAllowedType(declaredType)) {
    throw invalidFile("Only JPEG, PNG, WebP and GIF images are allowed");
  }

  const detectedType = detectProfilePictureType(data);
  if (!detectedType) {
    throw invalidFile("Only JPEG, PNG, WebP and GIF images are allowed");
  }

  if (detectedType !== declaredType) {
    throw invalidFile("File content does not match its image type");
  }

  return { data, contentType: detectedType };
}

function asBuffer(value: unknown): Buffer {
  if (Buffer.isBuffer(value)) return value;
  if (value instanceof Uint8Array) return Buffer.from(value);

  if (typeof value === "object" && value !== null) {
    const candidate = value as { buffer?: unknown; data?: unknown };
    if (candidate.buffer instanceof Uint8Array) {
      return Buffer.from(candidate.buffer);
    }
    if (Array.isArray(candidate.data)) {
      return Buffer.from(candidate.data);
    }
  }

  throw new Error("Stored profile picture is not a binary buffer");
}

async function resolveOwnEmployee(userId: string): Promise<{
  _id: mongoose.Types.ObjectId;
  employeeId: string;
}> {
  if (!mongoose.isValidObjectId(userId)) {
    throw new NotFoundError("Employee record not found");
  }

  const user = await User.findById(userId).select("employeeRef").lean();
  if (!user || !user.employeeRef) {
    throw new NotFoundError("Employee record not found");
  }

  const employee = await Employee.findOne({
    _id: user.employeeRef,
    isDeleted: false,
  })
    .select("_id employeeId")
    .lean();

  if (!employee) throw new NotFoundError("Employee record not found");

  return {
    _id: employee._id as mongoose.Types.ObjectId,
    employeeId: employee.employeeId,
  };
}

export async function uploadOwnProfilePicture(
  userId: string,
  input: ProfilePictureUploadInput,
): Promise<EmployeeDTO> {
  const validated = validateUpload(input);
  const employee = await resolveOwnEmployee(userId);

  const version = randomUUID();
  const updatedAt = new Date();

  await ProfilePicture.findOneAndUpdate(
    { employee: employee._id },
    {
      $set: {
        data: validated.data,
        contentType: validated.contentType,
        size: validated.data.length,
        version,
        updatedAt,
      },
    },
    {
      upsert: true,
      returnDocument: "after",
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  );

  const updated = await Employee.findOneAndUpdate(
    { _id: employee._id, isDeleted: false },
    {
      $set: {
        profilePicture: {
          contentType: validated.contentType,
          size: validated.data.length,
          version,
          updatedAt,
        },
      },
    },
    { returnDocument: "after", runValidators: true },
  ).lean();

  if (!updated) {
    await ProfilePicture.deleteOne({ employee: employee._id });
    throw new NotFoundError("Employee record not found");
  }

  return toEmployeeDTO(updated as unknown as EmployeeDTOInput);
}

export async function removeOwnProfilePicture(
  userId: string,
): Promise<EmployeeDTO> {
  const employee = await resolveOwnEmployee(userId);

  const updated = await Employee.findOneAndUpdate(
    { _id: employee._id, isDeleted: false },
    { $set: { profilePicture: null } },
    { returnDocument: "after" },
  ).lean();

  if (!updated) throw new NotFoundError("Employee record not found");

  await ProfilePicture.deleteOne({ employee: employee._id });

  return toEmployeeDTO(updated as unknown as EmployeeDTOInput);
}

export async function getPublicProfilePicture(
  employeeCode: string,
): Promise<PublicProfilePicture> {
  const employee = await Employee.findOne({
    employeeId: employeeCode.trim(),
    isDeleted: false,
  })
    .select("_id profilePicture")
    .lean();

  const metadata = employee?.profilePicture;
  if (!employee || !metadata?.version) {
    throw new NotFoundError("Profile picture not found");
  }

  const picture = await ProfilePicture.findOne({
    employee: employee._id,
    version: metadata.version,
  }).lean();

  if (!picture) throw new NotFoundError("Profile picture not found");

  return {
    data: asBuffer(picture.data),
    contentType: picture.contentType as ProfilePictureType,
    version: picture.version,
  };
}
