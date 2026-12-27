"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { meKeys } from "@/features/leaves/query-keys";
import { removeOwnProfilePicture } from "@/features/profile/api";

export function useRemoveProfilePicture() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: removeOwnProfilePicture,
    onSuccess: (profile) => {
      queryClient.setQueryData(meKeys.profile(), profile);
      toast.success("Profile picture removed");
    },
  });
}
