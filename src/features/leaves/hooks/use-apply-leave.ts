"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { applyForLeave } from "@/features/leaves/api";
import { meKeys } from "@/features/leaves/query-keys";
import { formatCalendarDate } from "@/lib/format";
import type { ApplyLeaveInput } from "@/shared/schemas/leave.schema";

export function useApplyLeave() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: ApplyLeaveInput) => applyForLeave(input),
    onSuccess: async (leave) => {
      await queryClient.invalidateQueries({ queryKey: meKeys.leaves() });
      toast.success("Leave application submitted", {
        description: `${formatCalendarDate(leave.startDate)} – ${formatCalendarDate(leave.endDate)} · Awaiting approval`,
      });
    },
  });
}
