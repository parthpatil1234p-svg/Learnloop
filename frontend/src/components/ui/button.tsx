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
    "bg-primary text-primary-ink border border-primary shadow-paper-1 hover:bg-primary-hover hover:border-primary-hover active:bg-primary-press active:translate-y-px active:shadow-none",
  secondary:
    "bg-card text-ink border border-line shadow-paper-1 hover:border-line-hover hover:bg-rail active:bg-sunken active:translate-y-px active:shadow-none",
  ghost:
    "bg-transparent text-ink-2 border border-transparent hover:bg-sunken hover:text-ink active:bg-line",
  destructive:
    "bg-card text-error border border-line shadow-paper-1 hover:bg-[var(--ll-error-bg)] hover:border-[var(--ll-error-border)] active:translate-y-px active:shadow-none",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-[30px] px-3 text-[13px] rounded-[6px] gap-1.5 ll-touch-target",
  md: "h-9 px-3.5 text-sm rounded-[8px] gap-2 ll-touch-target",
  lg: "h-11 px-4 text-sm rounded-[8px] gap-2",
  icon: "h-8 w-8 p-0 text-sm rounded-[6px] ll-touch-target",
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
          "inline-flex shrink-0 items-center justify-center overflow-hidden font-sans font-medium leading-[1.25] tracking-[0.005em] select-none transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-[var(--ease-out)]",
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
