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
  "#14213d",
  "#4f46e5",
  "#0b5fa5",
  "#2f7d4f",
  "#ffd84d",
  "#06b6d4",
  "#4f46e5",
  "#14213d",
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
          "group relative isolate overflow-hidden rounded-[8px] border border-outline-variant bg-surface-container transition-transform duration-200 hover:-translate-y-0.5",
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
            "glow-conic pointer-events-none absolute -inset-[1px] -z-10 rounded-[inherit] border-2 opacity-20 transition-opacity duration-300 group-hover:opacity-65",
            paused && "[animation-play-state:paused]"
          )}
          style={{ filter: "blur(5px)" }}
        />
        <div className="relative z-10 h-full w-full">{children}</div>
      </div>
    );
  }
);

GlowBorderCard.displayName = "GlowBorderCard";

export default GlowBorderCard;
