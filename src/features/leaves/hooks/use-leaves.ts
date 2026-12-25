"use client";

import { useQuery } from "@tanstack/react-query";

import { listLeaves } from "@/features/leaves/api";
import { leaveKeys } from "@/features/leaves/query-keys";
import type { LeaveQuery } from "@/shared/schemas/leave.schema";

export function useLeaves(query: Partial<LeaveQuery>) {
  return useQuery({
    queryKey: leaveKeys.list(query),
    queryFn: ({ signal }) => listLeaves(query, signal),
  });
}
