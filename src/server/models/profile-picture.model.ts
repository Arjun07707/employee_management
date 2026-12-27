import "server-only";

import {
  Schema,
  model,
  models,
  type InferSchemaType,
  type Model,
} from "mongoose";

import { PROFILE_PICTURE_TYPES } from "@/shared/constants";

const profilePictureSchema = new Schema(
  {
    employee: {
      type: Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },
    data: {
      type: Buffer,
      required: true,
    },
    contentType: {
      type: String,
      enum: PROFILE_PICTURE_TYPES,
      required: true,
    },
    size: {
      type: Number,
      required: true,
      min: 1,
    },
    version: {
      type: String,
      required: true,
    },
  },
  { timestamps: true, versionKey: false },
);

profilePictureSchema.index(
  { employee: 1 },
  { unique: true, name: "uniq_profile_picture_employee" },
);

export type ProfilePictureDoc = InferSchemaType<typeof profilePictureSchema>;

export const ProfilePicture: Model<ProfilePictureDoc> =
  (models.ProfilePicture as Model<ProfilePictureDoc> | undefined) ??
  model<ProfilePictureDoc>("ProfilePicture", profilePictureSchema);
