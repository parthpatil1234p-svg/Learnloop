"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface PaperCardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  padding?: "none" | "compact" | "default" | "blotter";
  shadow?: 1 | 2;
}

const PADDING_MAP = {
  none: "",
  compact: "p-4",
  default: "p-5",
  blotter: "p-6",
};

export const PaperCard = React.forwardRef<HTMLDivElement, PaperCardProps>(
  (
    {
      interactive = false,
      padding = "default",
      shadow = 1,
      className,
      style,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <div
        ref={ref}
        data-surface=""
        className={cn(
          "relative rounded-[12px] border border-line bg-card text-ink",
          shadow === 2 ? "shadow-paper-2" : "shadow-paper-1",
          interactive &&
            "transition-[border-color,box-shadow,transform] duration-200 ease-[var(--ease-out)] hover:-translate-y-0.5 hover:border-line-hover hover:shadow-paper-2 active:translate-y-0 active:shadow-paper-1",
          PADDING_MAP[padding],
          className
        )}
        style={{
          boxShadow:
            shadow === 2
              ? "var(--ll-shadow-2), var(--ll-inset-paper)"
              : "var(--ll-shadow-1), var(--ll-inset-paper)",
          ...style,
        }}
        {...props}
      >
        {children}
      </div>
    );
  }
);

PaperCard.displayName = "PaperCard";
