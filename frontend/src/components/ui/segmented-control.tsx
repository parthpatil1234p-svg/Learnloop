"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface SegmentedItem<T extends string = string> {
  id: T;
  label: string;
  count?: number;
  title?: string;
}

interface SegmentedControlProps<T extends string> {
  items: readonly SegmentedItem<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId: string;
  ariaLabel?: string;
  className?: string;
}

export function SegmentedControl<T extends string>({
  items,
  value,
  onChange,
  layoutId,
  ariaLabel = "View mode",
  className,
}: SegmentedControlProps<T>) {
  const prefersReducedMotion = useReducedMotion();

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = items.findIndex((item) => item.id === value);
    if (idx === -1) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      onChange(items[(idx + 1) % items.length].id);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      onChange(items[(idx - 1 + items.length) % items.length].id);
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={cn(
        "inline-flex h-8 items-center rounded-[8px] border border-line bg-sunken p-[2px]",
        className
      )}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            title={item.title}
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(item.id)}
            className={cn(
              "relative inline-flex h-[26px] items-center gap-1.5 rounded-[6px] px-3 text-[13px] font-medium transition-colors duration-150",
              active ? "text-ink" : "text-ink-muted hover:text-ink"
            )}
          >
            {active && (
              <motion.span
                layoutId={prefersReducedMotion ? undefined : layoutId}
                transition={{
                  type: "spring",
                  stiffness: 520,
                  damping: 40,
                  mass: 0.7,
                }}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[6px] border border-line bg-card shadow-paper-1"
              />
            )}
            <span className="relative z-10">{item.label}</span>
            {typeof item.count === "number" && (
              <span className="relative z-10 font-mono text-[11px] font-normal tabular-nums text-ink-muted">
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
