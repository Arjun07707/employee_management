import { apiFetch, apiFetchPaginated } from "@/lib/api-client";
import type { Pagination } from "@/shared/types/api";
import type { Employee } from "@/shared/types/employee";
import type { LeaveRequest } from "@/shared/types/leave";
import type {
  ApplyLeaveInput,
  LeaveQuery,
  ReviewLeaveInput,
} from "@/shared/schemas/leave.schema";

export function getOwnProfile(signal?: AbortSignal): Promise<Employee> {
  return apiFetch<Employee>("/api/me/profile", signal ? { signal } : {});
}

export function listOwnLeaves(signal?: AbortSignal): Promise<LeaveRequest[]> {
  return apiFetch<LeaveRequest[]>("/api/me/leaves", signal ? { signal } : {});
}

export function applyForLeave(input: ApplyLeaveInput): Promise<LeaveRequest> {
  return apiFetch<LeaveRequest>("/api/me/leaves", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export interface LeaveListResult {
  data: LeaveRequest[];
  pagination: Pagination;
}

export function listLeaves(
  query: Partial<LeaveQuery>,
  signal?: AbortSignal,
): Promise<LeaveListResult> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return apiFetchPaginated<LeaveRequest>(
    `/api/leaves${qs ? `?${qs}` : ""}`,
    signal ? { signal } : {},
  );
}

export function reviewLeave(
  id: string,
  input: ReviewLeaveInput,
): Promise<LeaveRequest> {
  return apiFetch<LeaveRequest>(`/api/leaves/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}
