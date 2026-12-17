"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface UnderlineTabItem<T extends string = string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
}

interface UnderlineTabsProps<T extends string> {
  items: readonly UnderlineTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId: string;
  ariaLabel?: string;
  className?: string;
}

export function UnderlineTabs<T extends string>({
  items,
  value,
  onChange,
  layoutId,
  ariaLabel = "Tabs",
  className,
}: UnderlineTabsProps<T>) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn("flex h-10 items-center gap-6 border-b border-line", className)}
    >
      {items.map((item) => {
        const active = value === item.id;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={cn(
              "relative inline-flex h-10 items-center gap-1.5 whitespace-nowrap px-0 text-sm font-medium transition-colors duration-150 focus-visible:rounded-[4px]",
              active ? "text-ink" : "text-ink-muted hover:text-ink"
            )}
          >
            {item.icon}
            <span>{item.label}</span>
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
                className="pointer-events-none absolute inset-x-0 bottom-[-1px] h-[2px] bg-ink"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
