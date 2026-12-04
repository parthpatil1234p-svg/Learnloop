"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

type BrandLogoSize = "sm" | "md";

interface BrandLogoProps {
  size?: BrandLogoSize;
  compactOnMobile?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<BrandLogoSize, { icon: string; wordmark: string }> = {
  sm: { icon: "h-7 w-7", wordmark: "h-7 w-auto" },
  md: { icon: "h-8 w-8", wordmark: "h-8 w-auto" },
};

function BrandMarkPrimitives({ gradientId }: { gradientId: string }) {
  return (
    <>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6366F1" />
          <stop offset="1" stopColor="#4338CA" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gradientId})`} />
      <path
        d="M47.59 23A18 18 0 1 1 32 14"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <polygon
        points="34,8 44,14 34,20"
        fill="#FFFFFF"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M27 24V38H38"
        fill="none"
        stroke="#4CD7F6"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  );
}

/**
 * Shared Learnloop brand logo synced automatically with the active dark/light theme.
 */
export function BrandLogo({
  size = "md",
  compactOnMobile = false,
  className,
}: BrandLogoProps) {
  const baseId = useId();
  const dimensions = SIZE_CLASSES[size];

  return (
    <span className={cn("inline-flex shrink-0 items-center", className)}>
      {compactOnMobile && (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 64 64"
          role="img"
          aria-label="Learnloop"
          className={cn(dimensions.icon, "block sm:hidden")}
        >
          <BrandMarkPrimitives gradientId={`${baseId}-icon`} />
        </svg>
      )}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 280 64"
        role="img"
        aria-label="Learnloop"
        className={cn(dimensions.wordmark, compactOnMobile ? "hidden sm:block" : "block")}
      >
        <BrandMarkPrimitives gradientId={`${baseId}-wordmark`} />
        <text
          x="80"
          y="44"
          fontFamily="var(--font-geist),Inter,'Segoe UI',system-ui,-apple-system,sans-serif"
          fontSize="34"
          fontWeight="700"
          letterSpacing="-0.5"
          className="fill-[#0F172A] dark:fill-[#E2E8F0]"
        >
          Learn
          <tspan className="fill-[#4F46E5] dark:fill-[#C0C1FF]">loop</tspan>
        </text>
      </svg>
    </span>
  );
}
