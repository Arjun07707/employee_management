import type { NextRequest } from "next/server";

import {
  MAX_PROFILE_PICTURE_BYTES,
  MAX_PROFILE_PICTURE_MB,
} from "@/shared/constants";
import { ok } from "@/server/http/api-response";
import { BadRequestError, UnauthorizedError } from "@/server/http/errors";
import { withApi } from "@/server/http/with-api";
import {
  removeOwnProfilePicture,
  uploadOwnProfilePicture,
} from "@/server/services/profile-picture.service";

const MULTIPART_OVERHEAD_BYTES = 64 * 1024;

async function readUploadedFile(request: NextRequest): Promise<File> {
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (
    Number.isFinite(contentLength) &&
    contentLength > MAX_PROFILE_PICTURE_BYTES + MULTIPART_OVERHEAD_BYTES
  ) {
    throw new BadRequestError(
      `Image must be at most ${MAX_PROFILE_PICTURE_MB} MB`,
      [
        {
          field: "file",
          message: `Image must be at most ${MAX_PROFILE_PICTURE_MB} MB`,
        },
      ],
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    throw new BadRequestError("Invalid upload request", [
      { field: "file", message: "Select an image file to upload" },
    ]);
  }

  const file = form.get("file");
  if (!file || typeof file === "string") {
    throw new BadRequestError("Select an image file to upload", [
      { field: "file", message: "Select an image file to upload" },
    ]);
  }

  return file;
}

export const POST = withApi(
  { roles: ["admin", "viewer", "employee"] },
  async (request, { user }) => {
    if (!user) throw new UnauthorizedError();

    const file = await readUploadedFile(request);
    const data = Buffer.from(await file.arrayBuffer());
    const profile = await uploadOwnProfilePicture(user.id, {
      data,
      contentType: file.type,
    });

    return ok(profile, "Profile picture updated successfully");
  },
);

export const DELETE = withApi(
  { roles: ["admin", "viewer", "employee"] },
  async (_request, { user }) => {
    if (!user) throw new UnauthorizedError();
    return ok(
      await removeOwnProfilePicture(user.id),
      "Profile picture removed successfully",
    );
  },
);
