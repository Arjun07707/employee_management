"use client";

import { useQuery } from "@tanstack/react-query";

import { listOwnLeaves } from "@/features/leaves/api";
import { meKeys } from "@/features/leaves/query-keys";

export function useOwnLeaves() {
  return useQuery({
    queryKey: meKeys.leaves(),
    queryFn: ({ signal }) => listOwnLeaves(signal),
  });
}
