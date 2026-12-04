"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface GlowBorderCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode;
  animationDuration?: number;
  gradientColors?: string[];
  paused?: boolean;
}

const DEFAULT_COLORS = [
  "#6366f1",
  "#4f46e5",
  "#06b6d4",
  "#10b981",
  "#818cf8",
  "#22d3ee",
  "#34d399",
  "#6366f1",
];

export const GlowBorderCard = React.forwardRef<HTMLDivElement, GlowBorderCardProps>(
  (
    {
      children,
      className,
      animationDuration = 6,
      gradientColors = DEFAULT_COLORS,
      paused = false,
      style,
      ...props
    },
    ref
  ) => {
    const colorVars: Record<string, string> = {};
    for (let i = 0; i < 8; i++) {
      colorVars[`--glow-color-${i + 1}`] = gradientColors[i % gradientColors.length];
    }

    return (
      <div
        ref={ref}
        className={cn(
          "relative isolate overflow-hidden rounded-xl border border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#121826]/90",
          className
        )}
        style={
          {
            "--glow-animation-duration": `${animationDuration}s`,
            ...colorVars,
            ...style,
          } as React.CSSProperties
        }
        {...props}
      >
        <div
          className={cn(
            "glow-conic pointer-events-none absolute -inset-[1px] -z-10 rounded-[inherit] border-2 opacity-25 transition-opacity duration-300 group-hover:opacity-60",
            paused && "[animation-play-state:paused]"
          )}
          style={{ filter: "blur(6px)" }}
        />
        <div className="relative z-10 h-full w-full">{children}</div>
      </div>
    );
  }
);

GlowBorderCard.displayName = "GlowBorderCard";

export default GlowBorderCard;
