"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Loader2,
  RotateCw,
  Sparkles,
  XCircle,
} from "lucide-react";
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
  onArtifactCreated: (artifact: StudyArtifactRecord) => void;
  onCitationClick: (citation: CitationRef) => void;
}

const RATING_BADGE: Record<
  "new" | FlashcardConfidence,
  { label: string; className: string }
> = {
  new: {
    label: "New",
    className: "border-outline-variant bg-surface-container-high text-on-surface-variant",
  },
  again: {
    label: "Learning · Again",
    className: "border-error/40 bg-error-container text-error",
  },
  hard: {
    label: "Hard",
    className: "border-warning/40 bg-warning-container text-warning",
  },
  good: {
    label: "Good · Review",
    className: "border-secondary/40 bg-secondary-container text-secondary",
  },
  easy: {
    label: "Easy · Mastered",
    className: "border-tertiary/40 bg-tertiary-container text-tertiary",
  },
};

export function FlashcardsStudio({
  studySetId,
  artifacts,
  initialProgress,
  hasReadySources,
  onArtifactCreated,
  onCitationClick,
}: FlashcardsStudioProps) {
  const [cardCount, setCardCount] = useState<8 | 12 | 16>(8);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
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
    setShowHint(false);
  }, [deckArtifact?.id]);

  const handleRate = useCallback(
    async (confidence: FlashcardConfidence) => {
      if (!activeCard || !deckArtifact) return;
      setConfidenceMap((prev) => ({ ...prev, [activeCard.id]: confidence }));
      recordFlashcardProgress(studySetId, deckArtifact.id, activeCard.id, confidence).catch(() => null);
      if (currentIdx < cards.length - 1) {
        setFlipped(false);
        setShowHint(false);
        setCurrentIdx((i) => i + 1);
      }
    },
    [activeCard, cards.length, currentIdx, deckArtifact, studySetId]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement)?.tagName)) return;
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
  }, [cards.length, handleRate]);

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
  const masteryPct = cards.length > 0 ? Math.round((masteredCount / cards.length) * 100) : 0;

  const citationMeta = activeCard
    ? deck?.source_map?.find((s) => s.ref === activeCard.citation_ref)
    : undefined;

  const activeStateKey: "new" | FlashcardConfidence = activeCard
    ? confidenceMap[activeCard.id] || "new"
    : "new";
  const activeStateMeta = RATING_BADGE[activeStateKey];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-outline-variant bg-surface-container-low p-4">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-on-surface-variant">Cards:</span>
          {([8, 12, 16] as const).map((cnt) => (
            <button
              key={cnt}
              type="button"
              onClick={() => setCardCount(cnt)}
              className={cn(
                "min-h-9 rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition",
                cardCount === cnt
                  ? "border-primary bg-primary-container text-on-primary"
                  : "border-outline-variant bg-surface-container text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
              )}
            >
              {cnt}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {deck && (
            <button
              type="button"
              onClick={() =>
                triggerFileDownload(
                  `${deck.deck_title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-anki.csv`,
                  flashcardsToAnkiCsv(deck),
                  "text/csv;charset=utf-8"
                )
              }
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-outline-variant bg-surface-container px-3 py-2 text-xs font-semibold text-on-surface transition hover:bg-surface-container-high"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Anki CSV</span>
            </button>
          )}
          <button
            type="button"
            disabled={loading || !hasReadySources}
            onClick={handleGenerate}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-primary-container px-4 py-2 text-xs font-semibold text-on-primary transition hover:opacity-90 disabled:cursor-not-allowed disabled:bg-surface-container-highest disabled:text-on-surface-variant disabled:opacity-80"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            <span>{deck ? "New Deck" : "Generate Flashcards"}</span>
          </button>
        </div>
      </div>

      {error && (
        <p className="flex items-start gap-2 rounded-xl border border-error/30 bg-error-container p-3 text-xs text-error">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </p>
      )}

      {!activeCard ? (
        <div className="rounded-2xl border border-dashed border-outline-variant p-12 text-center">
          <Sparkles className="mx-auto mb-3 h-7 w-7 text-primary" />
          <p className="text-sm font-semibold text-on-surface">No flashcards yet</p>
          <p className="mt-1 text-xs text-on-surface-variant">
            Click Generate Flashcards to build an active recall deck.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Mastery Header */}
          <div className="rounded-2xl border border-outline-variant bg-surface-container-low p-4">
            <div className="mb-2 flex items-center justify-between font-mono text-xs">
              <span className="text-on-surface">
                Card {currentIdx + 1} of {cards.length}
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-tertiary">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {masteryPct}% Mastered ({masteredCount}/{cards.length})
                </span>
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-highest">
              <div
                className="h-full rounded-full bg-tertiary transition-all duration-300"
                style={{ width: `${masteryPct}%` }}
              />
            </div>
          </div>

          {/* 3D Flip Card */}
          <div className="perspective-[1200px]">
            <motion.div
              role="button"
              tabIndex={0}
              aria-label="Flip flashcard"
              onClick={() => setFlipped((f) => !f)}
              onKeyDown={(e) => {
                if (e.key === "Enter") setFlipped((f) => !f);
              }}
              animate={{ rotateY: flipped ? 180 : 0 }}
              transition={{ type: "spring", stiffness: 240, damping: 24 }}
              style={{ transformStyle: "preserve-3d" }}
              className="relative min-h-[270px] w-full cursor-pointer select-none"
            >
              {/* Front */}
              <div
                style={{ backfaceVisibility: "hidden" }}
                className="absolute inset-0 flex flex-col justify-between rounded-2xl border border-outline-variant bg-surface-container p-6 shadow-xl"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full border border-primary/35 bg-primary-container/15 px-2.5 py-0.5 font-mono text-[11px] uppercase text-primary">
                      {activeCard.difficulty}
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px]",
                        activeStateMeta.className
                      )}
                    >
                      {activeStateKey === "easy" && <CheckCircle2 className="h-3 w-3 shrink-0" />}
                      <span>{activeStateMeta.label}</span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (citationMeta) onCitationClick(citationMeta);
                    }}
                    className="inline-flex min-h-8 items-center rounded border border-secondary/35 bg-secondary-container px-2.5 py-1 font-mono text-[11px] text-secondary transition hover:opacity-80"
                  >
                    [{citationMeta ? citationMeta.locator : `Ref ${activeCard.citation_ref}`}]
                  </button>
                </div>

                <p className="my-auto text-center text-lg font-semibold leading-relaxed text-on-surface">
                  {activeCard.front}
                </p>

                <div className="flex items-center justify-between text-xs text-on-surface-variant">
                  {activeCard.hint ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowHint((h) => !h);
                      }}
                      className="inline-flex items-center gap-1 font-medium text-secondary hover:underline"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>{showHint ? activeCard.hint : "Show Hint"}</span>
                    </button>
                  ) : (
                    <span />
                  )}
                  <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                    <RotateCw className="h-3 w-3" /> Space or click to flip
                  </span>
                </div>
              </div>

              {/* Back */}
              <div
                style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
                className="absolute inset-0 flex flex-col justify-between rounded-2xl border border-tertiary/45 bg-surface-container p-6 shadow-xl"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 rounded-full border border-tertiary/35 bg-tertiary-container px-2.5 py-0.5 font-mono text-[11px] uppercase text-tertiary">
                    <CheckCircle2 className="h-3 w-3" />
                    Answer
                  </span>
                  <span
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 font-mono text-[11px]",
                      activeStateMeta.className
                    )}
                  >
                    {activeStateMeta.label}
                  </span>
                </div>

                <p className="my-auto text-center text-base font-medium leading-relaxed text-on-surface">
                  {activeCard.back}
                </p>

                <div className="text-center font-mono text-[11px] text-on-surface-variant">
                  Rate recall below (`1` Again · `2` Hard · `3` Good · `4` Easy)
                </div>
              </div>
            </motion.div>
          </div>

          {/* Controls & 4-Button Confidence Rating */}
          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => {
                  setFlipped(false);
                  setShowHint(false);
                  setCurrentIdx((i) => Math.max(0, i - 1));
                }}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-outline-variant bg-surface-container text-on-surface transition hover:bg-surface-container-high disabled:text-disabled disabled:opacity-40"
                aria-label="Previous card"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={currentIdx === cards.length - 1}
                onClick={() => {
                  setFlipped(false);
                  setShowHint(false);
                  setCurrentIdx((i) => Math.min(cards.length - 1, i + 1));
                }}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-outline-variant bg-surface-container text-on-surface transition hover:bg-surface-container-high disabled:text-disabled disabled:opacity-40"
                aria-label="Next card"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid w-full grid-cols-2 gap-2 sm:w-auto sm:grid-cols-4">
              <button
                type="button"
                onClick={() => handleRate("again")}
                className={cn(
                  "min-h-10 rounded-xl border px-3.5 py-2 font-mono text-xs font-semibold transition",
                  confidenceMap[activeCard.id] === "again"
                    ? "border-error bg-error-container text-error ring-1 ring-error"
                    : "border-error/35 bg-error-container/70 text-error hover:bg-error-container"
                )}
              >
                1 · Again
              </button>
              <button
                type="button"
                onClick={() => handleRate("hard")}
                className={cn(
                  "min-h-10 rounded-xl border px-3.5 py-2 font-mono text-xs font-semibold transition",
                  confidenceMap[activeCard.id] === "hard"
                    ? "border-warning bg-warning-container text-warning ring-1 ring-warning"
                    : "border-warning/35 bg-warning-container/70 text-warning hover:bg-warning-container"
                )}
              >
                2 · Hard
              </button>
              <button
                type="button"
                onClick={() => handleRate("good")}
                className={cn(
                  "min-h-10 rounded-xl border px-3.5 py-2 font-mono text-xs font-semibold transition",
                  confidenceMap[activeCard.id] === "good"
                    ? "border-secondary bg-secondary-container text-secondary ring-1 ring-secondary"
                    : "border-secondary/35 bg-secondary-container/70 text-secondary hover:bg-secondary-container"
                )}
              >
                3 · Good
              </button>
              <button
                type="button"
                onClick={() => handleRate("easy")}
                className={cn(
                  "inline-flex items-center justify-center gap-1 rounded-xl border px-3.5 py-2 font-mono text-xs font-semibold transition",
                  confidenceMap[activeCard.id] === "easy"
                    ? "border-tertiary bg-tertiary-container text-tertiary ring-1 ring-tertiary"
                    : "border-tertiary/35 bg-tertiary-container/70 text-tertiary hover:bg-tertiary-container"
                )}
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>4 · Easy</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
