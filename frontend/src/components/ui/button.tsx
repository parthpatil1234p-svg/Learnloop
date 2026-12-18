"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "destructive";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  loadingLabel?: string;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-primary-ink border border-primary hover:bg-primary-hover hover:border-primary-hover active:bg-primary-press active:translate-y-px",
  secondary:
    "bg-card text-ink border border-line hover:border-line-hover hover:bg-sunken active:bg-[var(--ll-primary-soft)] active:translate-y-px",
  ghost:
    "bg-transparent text-ink-2 border border-transparent hover:bg-[var(--ll-primary-soft)] hover:text-ink active:bg-[var(--ll-primary-soft)]",
  destructive:
    "bg-card text-error border border-[var(--ll-danger-border)] hover:bg-[var(--ll-error-bg)] active:translate-y-px",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[13px] rounded-[6px] gap-1.5 ll-touch-target",
  md: "h-9 px-4 text-sm rounded-[6px] gap-2 ll-touch-target",
  lg: "h-10 px-5 text-sm rounded-[6px] gap-2",
  icon: "h-9 w-9 p-0 text-sm rounded-[6px] ll-touch-target",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "secondary",
      size = "md",
      loading = false,
      loadingLabel = "Generating…",
      disabled,
      className,
      children,
      type = "button",
      ...props
    },
    ref
  ) => {
    const isDisabled = Boolean(disabled || loading);

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={cn(
          "inline-flex shrink-0 items-center justify-center overflow-hidden font-sans font-medium leading-[1.25] select-none transition-[background-color,border-color,color,transform] duration-[120ms] ease-[var(--ease-standard)]",
          !className?.includes("absolute") && "relative",
          SIZE_CLASSES[size],
          loading
            ? "pointer-events-none bg-primary text-primary-ink border border-primary"
            : isDisabled
              ? "cursor-not-allowed bg-sunken text-ink-disabled border border-line shadow-none"
              : VARIANT_CLASSES[variant],
          className
        )}
        {...props}
      >
        {loading ? (
          <>
            <span>{loadingLabel}</span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden bg-transparent"
            >
              <span className="ll-progress-rule block h-full w-1/3 bg-primary-ink/60" />
            </span>
          </>
        ) : (
          children
        )}
      </button>
    );
  }
);

Button.displayName = "Button";
