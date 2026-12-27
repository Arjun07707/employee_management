"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { meKeys } from "@/features/leaves/query-keys";
import { uploadOwnProfilePicture } from "@/features/profile/api";

export function useUploadProfilePicture() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file: File) => uploadOwnProfilePicture(file),
    onSuccess: (profile) => {
      queryClient.setQueryData(meKeys.profile(), profile);
      toast.success("Profile picture saved");
    },
  });
}
