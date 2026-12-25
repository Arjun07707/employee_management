import "server-only";

import mongoose from "mongoose";

import type {
  ApplyLeaveInput,
  LeaveQuery,
  ReviewLeaveInput,
} from "@/shared/schemas/leave.schema";
import { parseLeaveDate } from "@/shared/schemas/leave.schema";
import type { Pagination } from "@/shared/types/api";
import type { LeaveRequest } from "@/shared/types/leave";
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from "@/server/http/errors";
import { Employee } from "@/server/models/employee.model";
import { Leave } from "@/server/models/leave.model";
import { User } from "@/server/models/user.model";
import { toLeaveRequestDTO, type LeaveDTOInput } from "@/server/utils/dto";

const EMPLOYEE_POPULATE = "employeeId name email department designation";
const REVIEWER_POPULATE = "name";

const POPULATE = [
  { path: "employee", select: EMPLOYEE_POPULATE },
  { path: "reviewedBy", select: REVIEWER_POPULATE },
];

export interface LeaveListResult {
  items: LeaveRequest[];
  pagination: Pagination;
}

function assertObjectId(id: string): void {
  if (!mongoose.isValidObjectId(id)) {
    throw new BadRequestError("Invalid leave id");
  }
}

function toDtoInput(document: unknown): LeaveDTOInput {
  return document as LeaveDTOInput;
}

async function resolveEmployeeIdForUser(userId: string): Promise<string> {
  const user = await User.findById(userId).select("employeeRef").lean();
  if (!user?.employeeRef) {
    throw new NotFoundError("Employee record not found");
  }

  const exists = await Employee.exists({
    _id: user.employeeRef,
    isDeleted: false,
  });
  if (!exists) {
    throw new NotFoundError("Employee record not found");
  }

  return String(user.employeeRef);
}

function normalizedDate(value: string, field: string): Date {
  const parsed = parseLeaveDate(value);
  if (!parsed) {
    throw new BadRequestError("Invalid leave date", [
      { field, message: "Enter a valid date" },
    ]);
  }
  return parsed;
}

export async function applyForLeave(
  userId: string,
  input: ApplyLeaveInput,
): Promise<LeaveRequest> {
  const employeeId = await resolveEmployeeIdForUser(userId);
  const startDate = normalizedDate(input.startDate, "startDate");
  const endDate = normalizedDate(input.endDate, "endDate");

  if (endDate.getTime() < startDate.getTime()) {
    throw new BadRequestError("End date cannot be before the start date", [
      { field: "endDate", message: "End date cannot be before the start date" },
    ]);
  }

  const overlap = await Leave.exists({
    employee: employeeId,
    status: { $in: ["pending", "approved"] },
    startDate: { $lte: endDate },
    endDate: { $gte: startDate },
  });

  if (overlap) {
    throw new ConflictError(
      "You already have a leave request overlapping these dates",
      [
        {
          field: "startDate",
          message: "You already have a leave request for these dates",
        },
      ],
    );
  }

  const created = await Leave.create({
    employee: employeeId,
    startDate,
    endDate,
    reason: input.reason,
    status: "pending",
    reviewedBy: null,
    reviewedAt: null,
    reviewNote: null,
  });

  const document = await Leave.findById(created._id).populate(POPULATE).lean();
  if (!document) throw new NotFoundError("Leave request not found");

  return toLeaveRequestDTO(toDtoInput(document));
}

export async function listOwnLeaves(userId: string): Promise<LeaveRequest[]> {
  const employeeId = await resolveEmployeeIdForUser(userId);

  const documents = await Leave.find({ employee: employeeId })
    .sort({ createdAt: -1 })
    .populate(POPULATE)
    .lean();

  return documents.map((document) => toLeaveRequestDTO(toDtoInput(document)));
}

export async function listLeaves(query: LeaveQuery): Promise<LeaveListResult> {
  const filter: Record<string, unknown> = {};
  if (query.status) filter.status = query.status;

  const skip = (query.page - 1) * query.limit;

  const [documents, total] = await Promise.all([
    Leave.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(query.limit)
      .populate(POPULATE)
      .lean(),
    Leave.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(total / query.limit);

  return {
    items: documents.map((document) => toLeaveRequestDTO(toDtoInput(document))),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
      hasNext: query.page < totalPages,
      hasPrev: query.page > 1,
    },
  };
}

export async function reviewLeave(
  id: string,
  reviewerUserId: string,
  input: ReviewLeaveInput,
): Promise<LeaveRequest> {
  assertObjectId(id);

  const document = await Leave.findOneAndUpdate(
    { _id: id, status: "pending" },
    {
      $set: {
        status: input.status,
        reviewedBy: reviewerUserId,
        reviewedAt: new Date(),
        reviewNote: input.reviewNote ? input.reviewNote : null,
      },
    },
    { returnDocument: "after" },
  )
    .populate(POPULATE)
    .lean();

  if (!document) {
    const existing = await Leave.exists({ _id: id });
    if (!existing) throw new NotFoundError("Leave request not found");
    throw new ConflictError("This leave request has already been reviewed");
  }

  return toLeaveRequestDTO(toDtoInput(document));
}
