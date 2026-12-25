import "server-only";

import {
  Schema,
  model,
  models,
  type InferSchemaType,
  type Model,
} from "mongoose";

import { LEAVE_STATUSES } from "@/shared/constants";

const leaveSchema = new Schema(
  {
    employee: {
      type: Schema.Types.ObjectId,
      ref: "Employee",
      required: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 500,
    },
    status: {
      type: String,
      enum: LEAVE_STATUSES,
      default: "pending",
      required: true,
    },
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    reviewNote: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },
  },
  { timestamps: true, versionKey: false },
);

leaveSchema.index(
  { employee: 1, createdAt: -1 },
  { name: "idx_leave_employee_created" },
);
leaveSchema.index(
  { status: 1, createdAt: -1 },
  { name: "idx_leave_status_created" },
);
leaveSchema.index(
  { employee: 1, status: 1, startDate: 1, endDate: 1 },
  { name: "idx_leave_overlap" },
);

export type LeaveDoc = InferSchemaType<typeof leaveSchema>;

export const Leave: Model<LeaveDoc> =
  (models.Leave as Model<LeaveDoc> | undefined) ??
  model<LeaveDoc>("Leave", leaveSchema);
