"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface RadialGlowButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children?: React.ReactNode;
}

export function RadialGlowButton({
  children = "Open Sample Notebook",
  className,
  ...props
}: RadialGlowButtonProps) {
  return (
    <div className="relative inline-block">
      <style>{`
        @property --rg-pos-x { syntax: '<percentage>'; initial-value: 38%; inherits: false; }
        @property --rg-pos-y { syntax: '<percentage>'; initial-value: 135%; inherits: false; }
        @property --rg-spread-x { syntax: '<percentage>'; initial-value: 130%; inherits: false; }
        @property --rg-spread-y { syntax: '<percentage>'; initial-value: 165%; inherits: false; }
        @property --rg-border-angle { syntax: '<angle>'; initial-value: 180deg; inherits: true; }

        .rg-button {
          position: relative;
          padding: 10px 18px;
          border: none;
          border-radius: 6px;
          font-size: 14px;
          font-weight: 500;
          color: #fcfbf7;
          background: radial-gradient(
            var(--rg-spread-x) var(--rg-spread-y) at var(--rg-pos-x) var(--rg-pos-y),
            #141413 28%,
            #14213d 58%,
            #0b5fa5 82%,
            #4f46e5 100%
          );
          cursor: pointer;
          overflow: hidden;
          transition: --rg-pos-x .65s, --rg-pos-y .65s, --rg-border-angle .65s, transform .15s;
        }
        .rg-button::before {
          content: '';
          position: absolute;
          inset: 0;
          padding: 1px;
          border-radius: inherit;
          background-image: linear-gradient(var(--rg-border-angle), rgba(11,95,165,0.85), rgba(255,216,77,0.45));
          mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
          mask-composite: exclude;
          pointer-events: none;
        }
        .rg-button:hover {
          --rg-pos-x: 12%;
          --rg-pos-y: 105%;
          --rg-border-angle: 220deg;
        }
        .rg-button:active {
          transform: scale(0.98);
        }
        @media (prefers-reduced-motion: reduce) {
          .rg-button {
            transition: none;
          }
          .rg-button:active {
            transform: none;
          }
        }
      `}</style>
      <button
        className={cn("rg-button inline-flex min-h-11 items-center gap-2", className)}
        type="button"
        {...props}
      >
        {children}
      </button>
    </div>
  );
}

export default RadialGlowButton;
