"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Download, Eye, Layers, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CitationChip } from "@/components/ui/citation-chip";
import { generateFlashcards, recordFlashcardProgress } from "@/lib/api";
import { flashcardsToAnkiCsv, triggerFileDownload } from "@/lib/export";
import type {
  CitationRef,
  FlashcardConfidence,
  FlashcardDeckContent,
  FlashcardProgressRecord,
  StudyArtifactRecord,
} from "@/lib/types";
import { cn } from "@/lib/utils";

interface FlashcardsStudioProps {
  studySetId: string;
  artifacts: StudyArtifactRecord[];
  initialProgress: FlashcardProgressRecord[];
  hasReadySources: boolean;
  isActive?: boolean;
  onArtifactCreated: (artifact: StudyArtifactRecord) => void;
  onCitationClick: (citation: CitationRef) => void;
}

const RATING_OPTIONS: {
  id: FlashcardConfidence;
  keyLabel: string;
  label: string;
  interval: string;
  textClass?: string;
}[] = [
  { id: "again", keyLabel: "1", label: "Again", interval: "<1m", textClass: "text-error" },
  { id: "hard", keyLabel: "2", label: "Hard", interval: "6m" },
  { id: "good", keyLabel: "3", label: "Good", interval: "1d" },
  { id: "easy", keyLabel: "4", label: "Easy", interval: "4d", textClass: "text-success" },
];

export function FlashcardsStudio({
  studySetId,
  artifacts,
  initialProgress,
  hasReadySources,
  isActive = true,
  onArtifactCreated,
  onCitationClick,
}: FlashcardsStudioProps) {
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardCount, setCardCount] = useState<8 | 12 | 16>(8);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [ratingsVisible, setRatingsVisible] = useState(false);
  const [reviewCompleted, setReviewCompleted] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [confidenceMap, setConfidenceMap] = useState<Record<string, FlashcardConfidence>>(() => {
    const map: Record<string, FlashcardConfidence> = {};
    for (const row of initialProgress) {
      map[row.card_id] = row.confidence;
    }
    return map;
  });

  const deckArtifact = artifacts.find((a) => a.artifact_type === "flashcards") || null;
  const deck = deckArtifact ? (deckArtifact.content as FlashcardDeckContent) : null;
  const cards = deck?.cards || [];
  const activeCard = cards[currentIdx] || null;

  useEffect(() => {
    setCurrentIdx(0);
    setFlipped(false);
    setRatingsVisible(false);
    setReviewCompleted(false);
    setShowHint(false);
  }, [deckArtifact?.id]);

  useEffect(() => {
    if (!flipped) {
      setRatingsVisible(false);
      return;
    }
    const timer = window.setTimeout(
      () => setRatingsVisible(true),
      prefersReducedMotion ? 0 : 180
    );
    return () => window.clearTimeout(timer);
  }, [flipped, prefersReducedMotion]);

  const handleRate = useCallback(
    async (confidence: FlashcardConfidence) => {
      if (!activeCard || !deckArtifact) return;
      setConfidenceMap((prev) => ({ ...prev, [activeCard.id]: confidence }));
      recordFlashcardProgress(studySetId, deckArtifact.id, activeCard.id, confidence).catch(
        () => null
      );
      if (currentIdx < cards.length - 1) {
        setFlipped(false);
        setShowHint(false);
        setCurrentIdx((i) => i + 1);
      } else {
        setReviewCompleted(true);
      }
    },
    [activeCard, cards.length, currentIdx, deckArtifact, studySetId]
  );

  useEffect(() => {
    if (!isActive) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const container = containerRef.current;
      if (!container || container.offsetParent === null) return;
      if (document.querySelector("dialog[open], [role='dialog']")) return;

      const target = e.target as HTMLElement | null;
      if (
        target &&
        (["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(target.tagName) ||
          target.isContentEditable ||
          target.getAttribute("role") === "button")
      ) {
        return;
      }

      if (e.code === "Space") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.code === "ArrowRight") {
        setFlipped(false);
        setShowHint(false);
        setCurrentIdx((i) => Math.min(cards.length - 1, i + 1));
      } else if (e.code === "ArrowLeft") {
        setFlipped(false);
        setShowHint(false);
        setCurrentIdx((i) => Math.max(0, i - 1));
      } else if (e.key === "1") {
        handleRate("again");
      } else if (e.key === "2") {
        handleRate("hard");
      } else if (e.key === "3") {
        handleRate("good");
      } else if (e.key === "4") {
        handleRate("easy");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cards.length, handleRate, isActive]);

  const handleGenerate = async () => {
    setLoading(true);
    setError("");
    try {
      const created = await generateFlashcards(studySetId, cardCount);
      onArtifactCreated(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate flashcards");
    } finally {
      setLoading(false);
    }
  };

  const masteredCount = cards.filter((c) => {
    const rating = confidenceMap[c.id];
    return rating === "good" || rating === "easy";
  }).length;

  const citationMeta = activeCard
    ? deck?.source_map?.find((s) => s.ref === activeCard.citation_ref)
    : undefined;

  return (
    <div ref={containerRef} className="mx-auto w-full max-w-[640px] space-y-6">
      {/* Quiet Deck Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-medium text-ink-muted">
            Cards
          </span>
          {([8, 12, 16] as const).map((cnt) => (
            <button
              key={cnt}
              type="button"
              onClick={() => setCardCount(cnt)}
              className={cn(
                "ll-touch-target h-[30px] rounded-[6px] border px-2.5 font-mono text-xs tabular-nums transition-colors",
                cardCount === cnt
                  ? "border-line-strong bg-card font-medium text-ink shadow-paper-1"
                  : "border-transparent text-ink-muted hover:bg-sunken hover:text-ink"
              )}
            >
              {cnt}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {deck && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() =>
                triggerFileDownload(
                  `${deck.deck_title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-anki.csv`,
                  flashcardsToAnkiCsv(deck),
                  "text/csv;charset=utf-8"
                )
              }
            >
              <Download className="h-4 w-4" strokeWidth={1.5} />
              <span>Anki CSV</span>
            </Button>
          )}
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={!hasReadySources}
            loading={loading}
            loadingLabel="Generating…"
            onClick={handleGenerate}
          >
            <span>{deck ? "New deck" : "Generate flashcards"}</span>
          </Button>
        </div>
      </div>

      {error && (
        <p className="flex items-start gap-2 rounded-[8px] border border-[var(--ll-error-border)] bg-[var(--ll-error-bg)] p-3 text-[13px] text-error">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
          <span>{error}</span>
        </p>
      )}

      {!activeCard ? (
        <div className="rounded-[12px] border border-dashed border-line-strong bg-card p-12 text-center">
          <Layers className="mx-auto mb-3 h-5 w-5 text-ink-muted" strokeWidth={1.5} />
          <p className="font-display text-[20px] font-medium text-ink">No cards due</p>
          <p className="mt-1 text-sm text-ink-muted">
            Generate an active-recall deck from your notebook sources.
          </p>
        </div>
      ) : reviewCompleted ? (
        <div className="rounded-[12px] border border-line bg-card p-12 text-center shadow-paper-1">
          <Layers className="mx-auto mb-3 h-5 w-5 text-ink-muted" strokeWidth={1.5} />
          <p className="font-display text-[20px] font-medium text-ink">No cards due</p>
          <p className="mt-1 text-sm text-ink-muted tabular-nums">
            {masteredCount} of {cards.length} marked Good or Easy.
          </p>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="mt-4"
            onClick={() => {
              setReviewCompleted(false);
              setCurrentIdx(0);
              setFlipped(false);
              setShowHint(false);
            }}
          >
            Review all
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* 16:10 Index Card */}
          <div className="[perspective:1200px]">
            <motion.div
              ref={cardRef}
              role="button"
              tabIndex={0}
              aria-label="Flip flashcard"
              onClick={() => setFlipped((f) => !f)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  e.stopPropagation();
                  setFlipped((f) => !f);
                }
              }}
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { rotateY: flipped ? 180 : 0 }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0.1 }
                  : { duration: 0.32, ease: [0.65, 0, 0.35, 1] }
              }
              style={{ transformStyle: "preserve-3d" }}
              className="relative aspect-[16/10] min-h-[280px] w-full cursor-pointer select-none"
            >
              {/* Front Face */}
              <div
                style={{
                  backfaceVisibility: "hidden",
                  boxShadow: "var(--ll-shadow-1), var(--ll-inset-paper)",
                }}
                className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[12px] border border-line bg-card p-6 sm:p-10"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-ink-muted">
                    Question
                  </span>
                  <div className="flex items-center gap-2">
                    <CitationChip
                      label={citationMeta ? citationMeta.locator : `Ref ${activeCard.citation_ref}`}
                      citation={citationMeta}
                      onInspectSource={onCitationClick}
                    />
                    <span className="font-mono text-xs tabular-nums text-ink-muted">
                      {currentIdx + 1} / {cards.length}
                    </span>
                  </div>
                </div>

                <p className="my-auto text-center font-display text-[22px] leading-[1.35] text-ink [text-wrap:balance] sm:text-[24px]">
                  {activeCard.front}
                </p>

                <div className="flex items-center justify-between gap-3 pb-1 text-xs text-ink-muted">
                  {activeCard.hint ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowHint((h) => !h);
                      }}
                      className="ll-touch-target inline-flex items-center gap-1.5 text-xs font-medium text-cite hover:underline"
                    >
                      <Eye className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                      <span>{showHint ? activeCard.hint : "Show hint"}</span>
                    </button>
                  ) : (
                    <span />
                  )}
                  <span className="font-mono text-[11px] text-ink-muted">Space to flip</span>
                </div>

                <div
                  aria-hidden="true"
                  className="ll-index-lines pointer-events-none absolute inset-x-0 bottom-0 h-[3px]"
                />
              </div>

              {/* Back Face */}
              <div
                style={{
                  backfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                  boxShadow: "var(--ll-shadow-1), var(--ll-inset-paper)",
                }}
                className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[12px] border border-line bg-card p-6 sm:p-10"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-ink-muted">
                    Answer
                  </span>
                  <span className="font-mono text-xs tabular-nums text-ink-muted">
                    {currentIdx + 1} / {cards.length}
                  </span>
                </div>

                <p className="my-auto text-center font-display text-[20px] leading-[1.45] text-ink [text-wrap:pretty] sm:text-[24px]">
                  {activeCard.back}
                </p>

                <div className="flex items-center justify-between pb-1 font-mono text-[11px] text-ink-muted">
                  <span>{masteredCount}/{cards.length} mastered</span>
                  <span>Keys 1–4 to rate</span>
                </div>

                <div
                  aria-hidden="true"
                  className="ll-index-lines pointer-events-none absolute inset-x-0 bottom-0 h-[3px]"
                />
              </div>
            </motion.div>
          </div>

          {/* Navigation + Delayed Post-Flip Rating Row */}
          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="icon"
                disabled={currentIdx === 0}
                onClick={() => {
                  setFlipped(false);
                  setShowHint(false);
                  setCurrentIdx((i) => Math.max(0, i - 1));
                }}
                aria-label="Previous card"
                className="h-9 w-9"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="icon"
                disabled={currentIdx === cards.length - 1}
                onClick={() => {
                  setFlipped(false);
                  setShowHint(false);
                  setCurrentIdx((i) => Math.min(cards.length - 1, i + 1));
                }}
                aria-label="Next card"
                className="h-9 w-9"
              >
                <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            </div>

            <div
              className={cn(
                "grid w-full grid-cols-4 gap-2 transition-[opacity,transform] duration-[180ms] ease-[var(--ease-out)] sm:w-auto",
                ratingsVisible || !flipped
                  ? "opacity-100 translate-y-0"
                  : "pointer-events-none opacity-0 translate-y-1.5"
              )}
            >
              {RATING_OPTIONS.map((opt) => (
                <Button
                  key={opt.id}
                  type="button"
                  variant="secondary"
                  onClick={() => handleRate(opt.id)}
                  className={cn(
                    "h-auto flex-col gap-0.5 py-2 px-3",
                    confidenceMap[activeCard.id] === opt.id && "border-line-strong bg-rail",
                    opt.textClass
                  )}
                >
                  <span className="text-[13px] font-medium leading-tight">
                    {opt.keyLabel} · {opt.label}
                  </span>
                  <span className="font-mono text-[11px] font-normal tabular-nums text-ink-muted">
                    {opt.interval}
                  </span>
                </Button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
