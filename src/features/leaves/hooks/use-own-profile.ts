"use client";

import { useQuery } from "@tanstack/react-query";

import { getOwnProfile } from "@/features/leaves/api";
import { meKeys } from "@/features/leaves/query-keys";

export function useOwnProfile() {
  return useQuery({
    queryKey: meKeys.profile(),
    queryFn: ({ signal }) => getOwnProfile(signal),
    staleTime: 60_000,
  });
}
