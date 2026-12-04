"use client";

import { cn } from "@/lib/utils";

type BrandLogoSize = "sm" | "md";

interface BrandLogoProps {
  size?: BrandLogoSize;
  compactOnMobile?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<BrandLogoSize, { icon: string; wordmark: string }> = {
  sm: { icon: "h-7 w-7", wordmark: "text-[18px]" },
  md: { icon: "h-7 w-7", wordmark: "text-[20px]" },
};

/**
 * Flat editorial notebook mark using solid ink and highlight fills with crisp Newsreader typography.
 */
export function BrandLogo({
  size = "md",
  compactOnMobile = false,
  className,
}: BrandLogoProps) {
  const dimensions = SIZE_CLASSES[size];

  return (
    <span className={cn("inline-flex shrink-0 items-center gap-2.5", className)}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 64"
        role="img"
        aria-label="Learnloop"
        className={cn(dimensions.icon, "shrink-0")}
      >
        <rect
          width="64"
          height="64"
          rx="8"
          className="fill-[#14213D] dark:fill-[#2C2A26]"
        />
        <rect
          x="1"
          y="1"
          width="62"
          height="62"
          rx="7"
          fill="none"
          className="stroke-[#14213D] dark:stroke-[#4A463E]"
          strokeWidth="2"
        />
        <path
          d="M47.59 23A18 18 0 1 1 32 14"
          fill="none"
          stroke="#FCFBF7"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <polygon
          points="34,8.5 44,14 34,19.5"
          fill="#FCFBF7"
          stroke="#FCFBF7"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M27 24V38H38"
          fill="none"
          stroke="#FFD84D"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={cn(
          "font-serif font-semibold leading-none tracking-[-0.02em] text-on-surface",
          dimensions.wordmark,
          compactOnMobile ? "hidden sm:inline" : "inline"
        )}
      >
        Learnloop
      </span>
    </span>
  );
}
