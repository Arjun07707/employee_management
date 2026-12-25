"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { reviewLeave } from "@/features/leaves/api";
import { leaveKeys } from "@/features/leaves/query-keys";
import { formatCalendarDate } from "@/lib/format";
import type { ReviewLeaveInput } from "@/shared/schemas/leave.schema";

export interface ReviewLeaveVariables {
  id: string;
  input: ReviewLeaveInput;
}

export function useReviewLeave() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: ReviewLeaveVariables) => reviewLeave(id, input),
    onSuccess: async (leave) => {
      await queryClient.invalidateQueries({ queryKey: leaveKeys.all });
      toast.success(
        leave.status === "approved" ? "Leave approved" : "Leave rejected",
        {
          description: `${leave.employee.name} · ${formatCalendarDate(leave.startDate)} – ${formatCalendarDate(leave.endDate)}`,
        },
      );
    },
  });
}
