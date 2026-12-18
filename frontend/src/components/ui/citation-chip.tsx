"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight } from "lucide-react";
import type { CitationRef } from "@/lib/types";
import { cn } from "@/lib/utils";

interface CitationChipProps {
  label?: string;
  citation?: CitationRef;
  excerpt?: string;
  onInspectSource?: (citation: CitationRef) => void;
  className?: string;
}

interface PopoverPlacement {
  leftPx: number;
  topPx: number;
  widthPx: number;
}

export function CitationChip({
  label,
  citation,
  excerpt,
  onInspectSource,
  className,
}: CitationChipProps) {
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [placement, setPlacement] = useState<PopoverPlacement>({
    leftPx: 16,
    topPx: 72,
    widthPx: 320,
  });
  const rootRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const hoverTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const popoverId = useId();

  const clearTimers = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  useEffect(() => clearTimers, []);

  const recomputePlacement = useCallback(() => {
    const anchor = rootRef.current;
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const popWidth = Math.min(320, window.innerWidth - 32);
    const estHeight = popoverRef.current?.offsetHeight || 168;

    let left = rect.left;
    if (left + popWidth > window.innerWidth - 16) {
      left = rect.right - popWidth;
    }
    const clampedLeft = Math.max(16, Math.min(left, window.innerWidth - 16 - popWidth));

    const spaceBelow = window.innerHeight - rect.bottom - 16;
    const spaceAbove = rect.top - 56;
    const flipAbove = spaceBelow < estHeight && spaceAbove > spaceBelow;
    const topPx = flipAbove
      ? Math.max(56, rect.top - estHeight - 8)
      : Math.min(window.innerHeight - estHeight - 16, rect.bottom + 8);

    setPlacement({
      leftPx: clampedLeft,
      topPx,
      widthPx: popWidth,
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    recomputePlacement();
    window.addEventListener("resize", recomputePlacement);
    window.addEventListener("scroll", recomputePlacement, true);
    return () => {
      window.removeEventListener("resize", recomputePlacement);
      window.removeEventListener("scroll", recomputePlacement, true);
    };
  }, [open, recomputePlacement]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPinned(false);
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        rootRef.current &&
        !rootRef.current.contains(target) &&
        !popoverRef.current?.contains(target)
      ) {
        setPinned(false);
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onPointerDown);
    };
  }, [open]);

  const chipText = label ?? (citation ? `[${citation.ref}]` : "[1]");

  const handleMouseEnter = () => {
    clearTimers();
    if (!pinned) {
      hoverTimerRef.current = window.setTimeout(() => setOpen(true), 150);
    }
  };

  const handleMouseLeave = () => {
    clearTimers();
    if (!pinned) {
      closeTimerRef.current = window.setTimeout(() => setOpen(false), 80);
    }
  };

  const handleChipClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    clearTimers();
    if (!citation) return;
    if (pinned) {
      setPinned(false);
      setOpen(false);
      return;
    }
    setPinned(true);
    setOpen(true);
    if (window.innerWidth >= 1280) {
      onInspectSource?.(citation);
    }
  };

  const previewText =
    excerpt ||
    (citation
      ? `Cited passage at ${citation.locator} from ${citation.source_title}.`
      : "Grounded source passage.");

  return (
    <span
      ref={rootRef}
      className="relative inline-block align-baseline"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? popoverId : undefined}
        aria-label={
          citation
            ? `Citation ${citation.ref}: ${citation.source_title} (${citation.locator})`
            : `Citation ${chipText}`
        }
        onClick={handleChipClick}
        className={cn(
          "ll-touch-target mx-[2px] inline-flex items-center rounded-[4px] bg-[var(--ll-cite-bg)] px-[6px] py-[1px] font-mono text-[12px] font-medium leading-[1.2] text-cite no-underline transition-colors duration-[120ms] hover:bg-[var(--ll-cite-bg-hover)] align-baseline",
          className
        )}
      >
        {chipText}
      </button>

      {open &&
        citation &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            id={popoverId}
            data-ll-portal=""
            role="dialog"
            aria-label={`Source citation ${citation.ref}`}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            style={{
              position: "fixed",
              left: `${placement.leftPx}px`,
              top: `${placement.topPx}px`,
              width: `${placement.widthPx}px`,
            }}
            className="fixed z-[60] rounded-[8px] border border-line bg-card p-[14px] text-left shadow-paper-2 transition-opacity duration-[120ms] ease-[var(--ease-standard)]"
          >
            <p
              className="line-clamp-2 text-[13px] font-medium leading-snug text-ink"
              title={citation.source_title}
            >
              {citation.source_title}
            </p>
            <p className="mt-0.5 truncate font-mono text-xs text-ink-muted tabular-nums">
              {citation.locator}
            </p>
            <p className="mt-2 line-clamp-6 font-display text-[16px] leading-[1.55] text-ink">
              {previewText}
            </p>
            {onInspectSource && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onInspectSource(citation);
                  setPinned(false);
                  setOpen(false);
                }}
                className="mt-2.5 inline-flex h-8 items-center gap-1 rounded-[6px] px-2 text-[13px] font-medium text-ink-2 transition-colors hover:bg-[var(--ll-primary-soft)] hover:text-ink"
              >
                <span>Open source</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            )}
          </div>,
          document.body
        )}
    </span>
  );
}
