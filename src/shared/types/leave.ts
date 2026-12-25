import type { Department, LeaveStatus } from "@/shared/constants";

export interface LeaveEmployeeSummary {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  department: Department;
  designation: string;
}

export interface LeaveReviewerSummary {
  id: string;
  name: string;
}

export interface LeaveRequest {
  id: string;
  employee: LeaveEmployeeSummary;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  status: LeaveStatus;
  reviewedBy: LeaveReviewerSummary | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  createdAt: string;
  updatedAt: string;
}
