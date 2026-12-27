import "server-only";

import type {
  Department,
  EmployeeStatus,
  LeaveStatus,
} from "@/shared/constants";
import type { Employee } from "@/shared/types/employee";
import type {
  LeaveEmployeeSummary,
  LeaveRequest,
  LeaveReviewerSummary,
} from "@/shared/types/leave";

export interface EmployeeProfilePictureInput {
  contentType?: string | null;
  size?: number | null;
  version?: string | null;
  updatedAt?: Date | string | null;
}

export interface EmployeeDTOInput {
  _id: unknown;
  employeeId: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  salary: number;
  joiningDate: Date | string;
  status: string;
  profilePicture?: EmployeeProfilePictureInput | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

function toIso(value: Date | string): string {
  return value instanceof Date
    ? value.toISOString()
    : new Date(value).toISOString();
}

/**
 * `.lean()` bypasses Mongoose toJSON transforms, so every service result
 * must be mapped through this function before it reaches an API response.
 */
export function toEmployeeDTO(document: EmployeeDTOInput): Employee {
  const picture = document.profilePicture;
  const hasPicture = Boolean(picture?.version && picture.updatedAt);
  const profilePictureUrl = hasPicture
    ? `/api/public/profile-pictures/${encodeURIComponent(document.employeeId)}?v=${encodeURIComponent(picture!.version!)}`
    : null;

  return {
    id: String(document._id),
    employeeId: document.employeeId,
    name: document.name,
    email: document.email,
    phone: document.phone,
    department: document.department as Department,
    designation: document.designation,
    salary: document.salary,
    joiningDate: toIso(document.joiningDate),
    status: document.status as EmployeeStatus,
    profilePictureUrl,
    profilePictureUpdatedAt:
      hasPicture && picture?.updatedAt ? toIso(picture.updatedAt) : null,
    createdAt: toIso(document.createdAt),
    updatedAt: toIso(document.updatedAt),
  };
}

export interface LeaveEmployeeInput {
  _id: unknown;
  employeeId: string;
  name: string;
  email: string;
  department: string;
  designation: string;
}

export interface LeaveReviewerInput {
  _id: unknown;
  name: string;
}

export interface LeaveDTOInput {
  _id: unknown;
  employee: LeaveEmployeeInput | null;
  startDate: Date | string;
  endDate: Date | string;
  reason: string;
  status: string;
  reviewedBy: LeaveReviewerInput | null;
  reviewedAt: Date | string | null;
  reviewNote: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

function toDateOnly(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return date.toISOString().slice(0, 10);
}

function leaveDays(start: Date | string, end: Date | string): number {
  const startMs = new Date(start).getTime();
  const endMs = new Date(end).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return 0;
  return Math.max(1, Math.round((endMs - startMs) / 86_400_000) + 1);
}

export function toLeaveRequestDTO(document: LeaveDTOInput): LeaveRequest {
  const employee: LeaveEmployeeSummary = document.employee
    ? {
        id: String(document.employee._id),
        employeeId: document.employee.employeeId,
        name: document.employee.name,
        email: document.employee.email,
        department: document.employee.department as Department,
        designation: document.employee.designation,
      }
    : {
        id: "",
        employeeId: "",
        name: "Unknown employee",
        email: "",
        department: "Operations",
        designation: "",
      };

  const reviewedBy: LeaveReviewerSummary | null = document.reviewedBy
    ? {
        id: String(document.reviewedBy._id),
        name: document.reviewedBy.name,
      }
    : null;

  return {
    id: String(document._id),
    employee,
    startDate: toDateOnly(document.startDate),
    endDate: toDateOnly(document.endDate),
    days: leaveDays(document.startDate, document.endDate),
    reason: document.reason,
    status: document.status as LeaveStatus,
    reviewedBy,
    reviewedAt: document.reviewedAt ? toIso(document.reviewedAt) : null,
    reviewNote: document.reviewNote ?? null,
    createdAt: toIso(document.createdAt),
    updatedAt: toIso(document.updatedAt),
  };
}
