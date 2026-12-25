"use client";

import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle } from "lucide-react";
import { toast } from "sonner";

import { applyLeaveSchema } from "@/shared/schemas/leave.schema";
import type { ApplyLeaveInput } from "@/shared/schemas/leave.schema";
import { useApplyLeave } from "@/features/leaves/hooks/use-apply-leave";
import { ApiError } from "@/lib/api-client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="caption mt-1.5 flex items-center gap-1.5 text-highlight-ink animate-slide-down">
      <AlertCircle
        className="size-4 shrink-0"
        strokeWidth={1.5}
        aria-hidden="true"
      />
      {message}
    </p>
  );
}

export function LeaveApplyForm() {
  const mutation = useApplyLeave();

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ApplyLeaveInput>({
    resolver: zodResolver(applyLeaveSchema),
    mode: "onTouched",
    defaultValues: {
      startDate: "",
      endDate: "",
      reason: "",
    },
  });

  const startDate = useWatch({ control, name: "startDate" });
  const reason = useWatch({ control, name: "reason" });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await mutation.mutateAsync(values);
      reset({ startDate: "", endDate: "", reason: "" });
    } catch (error) {
      if (error instanceof ApiError) {
        const fields = error.fieldErrors();
        let mapped = false;
        for (const [field, message] of Object.entries(fields)) {
          if (
            field === "startDate" ||
            field === "endDate" ||
            field === "reason"
          ) {
            setError(field, { message });
            mapped = true;
          }
        }
        if (!mapped) toast.error(error.message);
      } else {
        toast.error("Something went wrong. Please try again.");
      }
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="leave-start-date">Start date</Label>
          <Input
            id="leave-start-date"
            type="date"
            className="mt-1.5"
            aria-invalid={errors.startDate ? "true" : "false"}
            {...register("startDate")}
          />
          <FieldError message={errors.startDate?.message} />
        </div>

        <div>
          <Label htmlFor="leave-end-date">End date</Label>
          <Input
            id="leave-end-date"
            type="date"
            min={startDate || undefined}
            className="mt-1.5"
            aria-invalid={errors.endDate ? "true" : "false"}
            {...register("endDate")}
          />
          <FieldError message={errors.endDate?.message} />
        </div>
      </div>

      <div>
        <Label htmlFor="leave-reason">Reason</Label>
        <Textarea
          id="leave-reason"
          placeholder="Briefly explain the reason for your leave"
          maxLength={500}
          className="mt-1.5"
          aria-invalid={errors.reason ? "true" : "false"}
          {...register("reason")}
        />
        <div className="mt-1.5 flex items-start justify-between gap-3">
          <FieldError message={errors.reason?.message} />
          <p className="caption ml-auto shrink-0 text-muted-foreground">
            {reason.length}/500
          </p>
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" loading={isSubmitting} loadingText="Submitting">
          Apply for leave
        </Button>
      </div>
    </form>
  );
}
