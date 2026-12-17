"use client";

import { useEffect, useId, useRef, useState } from "react";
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

export function CitationChip({
  label,
  citation,
  excerpt,
  onInspectSource,
  className,
}: CitationChipProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLSpanElement>(null);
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

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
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
    hoverTimerRef.current = window.setTimeout(() => setOpen(true), 120);
  };

  const handleMouseLeave = () => {
    clearTimers();
    closeTimerRef.current = window.setTimeout(() => setOpen(false), 120);
  };

  const handleChipClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (citation && onInspectSource) {
      onInspectSource(citation);
      setOpen((prev) => !prev);
    } else if (citation) {
      setOpen((prev) => !prev);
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
          "mx-[2px] inline-flex items-center rounded-[3px] border border-[var(--ll-cite-border)] bg-transparent px-[5px] py-[1px] font-mono text-[0.75em] font-medium leading-[1.2] text-cite no-underline transition-colors duration-150 hover:bg-[var(--ll-cite-bg)] align-[0.08em]",
          className
        )}
      >
        {chipText}
      </button>

      {open && citation && (
        <div
          id={popoverId}
          role="dialog"
          aria-label={`Source citation ${citation.ref}`}
          className="absolute left-0 top-full z-40 mt-2 w-[320px] max-w-[calc(100vw-2rem)] rounded-[12px] border border-line bg-popover p-[14px] text-left shadow-paper-3 transition-[opacity,transform] duration-[180ms] ease-[var(--ease-out)]"
        >
          <p className="truncate font-mono text-[11px] text-ink-muted">
            {citation.source_title} · {citation.locator}
          </p>
          <p className="mt-1.5 line-clamp-3 font-display text-sm leading-relaxed text-ink">
            {previewText}
          </p>
          {onInspectSource && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onInspectSource(citation);
                setOpen(false);
              }}
              className="mt-2.5 inline-flex h-[30px] items-center gap-1 rounded-[6px] px-2 text-xs font-medium text-ink-2 transition-colors hover:bg-sunken hover:text-ink"
            >
              <span>Open in sources</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
          )}
        </div>
      )}
    </span>
  );
}
