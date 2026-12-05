"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";

export interface GenerateButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * The hue value (0-360) for the button's highlight color.
   * Default is 207 (Learnloop cobalt #0B5FA5).
   */
  hue?: number;
  /**
   * Controls the active "Generating" animation state.
   */
  isGenerating?: boolean;
  /**
   * Text shown when the button is idle.
   */
  idleLabel?: string;
  /**
   * Text shown while generation is active.
   */
  generatingLabel?: string;
  /**
   * Optional classes for the outer isolation wrapper.
   */
  wrapperClassName?: string;
}

const BUTTON_STYLES = `
  .gen-btn-wrap {
    isolation: isolate;
  }

  .gen-btn {
    --border-radius: 6px;
    --padding: 2px;
    --transition: 0.35s;
    --button-color: #141413;
    --button-accent: #14213d;

    position: relative;
    user-select: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 2.5rem;
    padding: 0.5rem 0.95rem;
    font-family: var(--font-sans), ui-sans-serif, system-ui, sans-serif;
    font-size: 0.75rem;
    line-height: 1rem;
    font-weight: 500;
    color: #fcfbf7;
    background: linear-gradient(160deg, var(--button-accent) 0%, var(--button-color) 70%);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.16),
      inset 0 -8px 14px -8px hsla(var(--highlight-color-hue), 85%, 58%, 0.25);
    border: 1px solid hsla(var(--highlight-color-hue), 72%, 56%, 0.45);
    border-radius: var(--border-radius);
    cursor: pointer;
    overflow: visible;
    transition:
      box-shadow var(--transition),
      border-color var(--transition),
      background var(--transition),
      transform 0.15s ease,
      opacity 0.2s ease;
  }

  .gen-btn::before {
    content: "";
    position: absolute;
    inset: calc(-1 * var(--padding));
    border-radius: calc(var(--border-radius) + var(--padding));
    pointer-events: none;
    background: linear-gradient(
      140deg,
      hsla(var(--highlight-color-hue), 90%, 60%, 0.35),
      rgba(255, 216, 77, 0.22),
      transparent 70%
    );
    opacity: 0.25;
    z-index: -1;
    transition: opacity var(--transition), box-shadow var(--transition);
  }

  .gen-btn::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
    background-image: linear-gradient(
      0deg,
      hsla(var(--highlight-color-hue), 95%, 68%, 0.34),
      hsla(var(--highlight-color-hue), 95%, 68%, 0.12) 45%,
      transparent 82%
    );
    opacity: 0;
    transition: opacity var(--transition);
  }

  .gen-btn-svg {
    position: relative;
    z-index: 1;
    width: 1rem;
    height: 1rem;
    flex-shrink: 0;
    margin-right: 0.45rem;
    fill: #ffd84d;
    animation: gen-flicker 2.4s ease-in-out infinite;
    filter: drop-shadow(0 0 4px rgba(255, 216, 77, 0.45));
    transition: fill var(--transition), filter var(--transition), transform var(--transition);
  }

  @keyframes gen-flicker {
    0%, 100% {
      opacity: 0.9;
      transform: scale(1);
    }
    50% {
      opacity: 1;
      transform: scale(1.08);
    }
  }

  .gen-txt-wrapper {
    position: relative;
    z-index: 1;
    display: grid;
    place-items: center;
  }

  .gen-txt-1,
  .gen-txt-2 {
    grid-area: 1 / 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    white-space: nowrap;
  }

  .gen-txt-1 {
    opacity: 1;
    transform: translateY(0);
    transition: opacity 0.16s ease 0.12s, transform 0.16s ease 0.12s;
  }

  .gen-txt-2 {
    opacity: 0;
    transform: translateY(2px);
    transition: opacity 0.1s ease 0s, transform 0.1s ease 0s;
  }

  .gen-btn-letter {
    position: relative;
    display: inline-block;
    color: rgba(252, 251, 247, 0.9);
    animation: gen-letter-anim 2.4s ease-in-out calc(var(--i, 0) * 0.045s) infinite;
    transition: color var(--transition), text-shadow var(--transition);
  }

  @keyframes gen-letter-anim {
    0%, 100% {
      color: rgba(252, 251, 247, 0.88);
      text-shadow: none;
    }
    45% {
      color: #ffffff;
      text-shadow: 0 0 8px hsla(var(--highlight-color-hue), 100%, 74%, 0.55);
    }
  }

  /* Active generation state (keeps vivid visual energy even when disabled=loading) */
  .gen-btn[data-generating="true"] {
    cursor: wait;
    border-color: hsla(var(--highlight-color-hue), 95%, 68%, 0.85);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.24),
      inset 0 -10px 18px -6px hsla(var(--highlight-color-hue), 95%, 62%, 0.45);
  }

  .gen-btn[data-generating="true"]::before {
    opacity: 0.85;
  }

  .gen-btn[data-generating="true"]::after {
    opacity: 0.9;
  }

  .gen-btn[data-generating="true"] .gen-txt-1 {
    opacity: 0;
    transform: translateY(-2px);
    transition: opacity 0.1s ease 0s, transform 0.1s ease 0s;
  }

  .gen-btn[data-generating="true"] .gen-txt-2 {
    opacity: 1;
    transform: translateY(0);
    transition: opacity 0.16s ease 0.12s, transform 0.16s ease 0.12s;
  }

  .gen-btn[data-generating="true"] .gen-txt-2 .gen-btn-letter {
    animation:
      gen-focused-letter-anim 0.65s ease-in-out calc(var(--i, 0) * 0.03s) forwards,
      gen-letter-anim 1.15s ease-in-out calc(0.55s + var(--i, 0) * 0.04s) infinite;
  }

  @keyframes gen-focused-letter-anim {
    0%, 100% {
      filter: blur(0px);
      transform: scale(1);
    }
    50% {
      transform: scale(1.16);
      filter: blur(2px) brightness(135%);
    }
  }

  .gen-btn[data-generating="true"] .gen-btn-svg {
    fill: #ffffff;
    animation: gen-spin-pulse 1.2s ease-in-out infinite;
    filter: drop-shadow(0 0 6px hsl(var(--highlight-color-hue), 100%, 70%));
  }

  @keyframes gen-spin-pulse {
    0%, 100% {
      transform: rotate(0deg) scale(1);
    }
    50% {
      transform: rotate(12deg) scale(1.14);
    }
  }

  /* Interactive hover & press states when enabled */
  .gen-btn:not(:disabled):hover {
    border-color: hsla(var(--highlight-color-hue), 95%, 70%, 0.8);
  }

  .gen-btn:not(:disabled):hover::before {
    opacity: 0.7;
  }

  .gen-btn:not(:disabled):hover::after {
    opacity: 0.8;
  }

  .gen-btn:not(:disabled):hover .gen-btn-svg {
    fill: #fff2a6;
    filter: drop-shadow(0 0 6px hsla(var(--highlight-color-hue), 100%, 74%, 0.75));
  }

  .gen-btn:not(:disabled):active {
    transform: scale(0.98);
  }

  .gen-btn:focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 2px;
  }

  /* Muted disabled state ONLY when idle (not actively generating) */
  .gen-btn:disabled[data-generating="false"] {
    cursor: not-allowed;
    background: var(--surface-container-highest);
    color: var(--on-surface-variant);
    border-color: var(--outline-variant);
    box-shadow: none;
  }

  .gen-btn:disabled[data-generating="false"]::before,
  .gen-btn:disabled[data-generating="false"]::after {
    opacity: 0;
  }

  .gen-btn:disabled[data-generating="false"] .gen-btn-svg {
    fill: var(--on-surface-variant);
    filter: none;
    animation: none;
  }

  .gen-btn:disabled[data-generating="false"] .gen-btn-letter {
    color: var(--on-surface-variant);
    text-shadow: none;
    animation: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .gen-btn,
    .gen-btn::before,
    .gen-btn::after,
    .gen-btn-svg,
    .gen-btn-letter,
    .gen-txt-1,
    .gen-txt-2 {
      animation: none !important;
      transition: none !important;
      transform: none !important;
    }
  }
`;

function AnimatedLetters({ text, prefix }: { text: string; prefix: string }) {
  return (
    <>
      {text.split("").map((letter, i) => (
        <span
          key={`${prefix}-${i}`}
          className="gen-btn-letter"
          style={{ "--i": i } as React.CSSProperties}
        >
          {letter === " " ? "\u00A0" : letter}
        </span>
      ))}
    </>
  );
}

/**
 * VengeanceUI-powered animated AI generation button tuned for Learnloop's editorial theme.
 */
export function GenerateButton({
  hue = 207,
  isGenerating: controlledIsGenerating,
  idleLabel = "Generate",
  generatingLabel = "Generating",
  wrapperClassName,
  className,
  style,
  onClick,
  disabled,
  ...props
}: GenerateButtonProps) {
  const [clickedUncontrolled, setClickedUncontrolled] = useState(false);

  const isGenerating =
    controlledIsGenerating !== undefined ? controlledIsGenerating : clickedUncontrolled;
  const activeLabel = isGenerating ? generatingLabel : idleLabel;

  return (
    <div className={cn("gen-btn-wrap relative inline-block", wrapperClassName)}>
      <style>{BUTTON_STYLES}</style>

      <button
        type="button"
        disabled={disabled}
        aria-busy={isGenerating}
        aria-label={activeLabel}
        className={cn("gen-btn", className)}
        data-generating={isGenerating}
        style={{ "--highlight-color-hue": `${hue}deg`, ...style } as React.CSSProperties}
        onClick={(e) => {
          if (controlledIsGenerating === undefined && !disabled) {
            setClickedUncontrolled(true);
          }
          onClick?.(e);
        }}
        {...props}
      >
        <svg
          aria-hidden="true"
          width={16}
          height={16}
          className="gen-btn-svg"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z"
          />
        </svg>

        <div aria-hidden="true" className="gen-txt-wrapper">
          <div className="gen-txt-1">
            <AnimatedLetters text={idleLabel} prefix="idle" />
          </div>
          <div className="gen-txt-2">
            <AnimatedLetters text={generatingLabel} prefix="gen" />
          </div>
        </div>
      </button>
    </div>
  );
}

export default GenerateButton;
