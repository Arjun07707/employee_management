"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        data-slot="textarea"
        className={cn(
          "flex min-h-[96px] w-full resize-y rounded-input border border-border-strong bg-surface px-3 py-2 text-sm text-foreground",
          "placeholder:text-muted-foreground/70",
          "[transition:border-color_0.2s,box-shadow_0.2s,background-color_0.2s]",
          "hover:border-foreground/40",
          "focus-visible:border-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highlight focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "aria-[invalid=true]:border-foreground",
          className,
        )}
        {...props}
      />
    );
  },
);
Textarea.displayName = "Textarea";
