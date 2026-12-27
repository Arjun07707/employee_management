import * as React from "react";
import Image from "next/image";

import { initials, tintIndex } from "@/lib/avatar";
import { cn } from "@/lib/utils";

const sizes = {
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-16 text-xl",
  xl: "size-20 text-2xl",
} as const;

const dimensions = {
  sm: 32,
  md: 40,
  lg: 64,
  xl: 80,
} as const satisfies Record<keyof typeof sizes, number>;

/** Four neutral tones; no gradients. Order matters (index = tintIndex % 4). */
const tones = [
  "bg-primary text-primary-foreground",
  "bg-surface-2 text-foreground",
  "bg-border-strong text-foreground",
  "border border-primary text-foreground",
] as const;

export interface AvatarProps {
  name: string;
  size?: keyof typeof sizes;
  src?: string | null;
  className?: string;
}

export function Avatar({ name, size = "md", src, className }: AvatarProps) {
  if (src) {
    return (
      <span
        className={cn(
          "relative inline-flex shrink-0 select-none overflow-hidden rounded-full bg-surface-2",
          sizes[size],
          className,
        )}
      >
        <Image
          src={src}
          alt={name}
          width={dimensions[size]}
          height={dimensions[size]}
          unoptimized
          className="size-full object-cover"
        />
      </span>
    );
  }

  const tone = tones[tintIndex(name)]!;

  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold",
        sizes[size],
        tone,
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
