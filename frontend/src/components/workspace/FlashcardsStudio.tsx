"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Download, Eye, Loader2, RotateCw, Sparkles } from "lucide-react";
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
        handleRate("good");
      } else if (e.key === "3") {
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

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121826]">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-slate-500">Cards:</span>
          {([8, 12, 16] as const).map((cnt) => (
            <button
              key={cnt}
              type="button"
              onClick={() => setCardCount(cnt)}
              className={cn(
                "rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition",
                cardCount === cnt
                  ? "border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300"
                  : "border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400"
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Anki CSV</span>
            </button>
          )}
          <button
            type="button"
            disabled={loading || !hasReadySources}
            onClick={handleGenerate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            <span>{deck ? "New Deck" : "Generate Flashcards"}</span>
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-300">
          {error}
        </p>
      )}

      {!activeCard ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center dark:border-slate-800">
          <Sparkles className="mx-auto mb-3 h-7 w-7 text-indigo-500" />
          <p className="text-sm font-semibold text-slate-900 dark:text-white">No flashcards yet</p>
          <p className="mt-1 text-xs text-slate-500">Click Generate Flashcards to build an active recall deck.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Mastery Header */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121826]">
            <div className="mb-2 flex items-center justify-between font-mono text-xs">
              <span className="text-slate-600 dark:text-slate-300">
                Card {currentIdx + 1} of {cards.length}
              </span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                {masteryPct}% Mastered ({masteredCount}/{cards.length})
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 transition-all duration-300"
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
                className="absolute inset-0 flex flex-col justify-between rounded-2xl border border-indigo-500/35 bg-white p-6 shadow-xl dark:bg-[#181f2e]"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 font-mono text-[11px] uppercase text-indigo-600 dark:text-indigo-300">
                    Prompt · {activeCard.difficulty}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (citationMeta) onCitationClick(citationMeta);
                    }}
                    className="rounded border border-cyan-500/30 bg-cyan-500/15 px-2 py-0.5 font-mono text-[11px] text-cyan-700 dark:text-cyan-300"
                  >
                    [{citationMeta ? citationMeta.locator : `Ref ${activeCard.citation_ref}`}]
                  </button>
                </div>

                <p className="my-auto text-center text-lg font-semibold leading-relaxed text-slate-900 dark:text-white">
                  {activeCard.front}
                </p>

                <div className="flex items-center justify-between text-xs text-slate-500">
                  {activeCard.hint ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowHint((h) => !h);
                      }}
                      className="inline-flex items-center gap-1 font-medium text-cyan-600 hover:underline dark:text-cyan-400"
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
                className="absolute inset-0 flex flex-col justify-between rounded-2xl border border-emerald-500/40 bg-slate-50 p-6 shadow-xl dark:bg-[#121c27]"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] uppercase text-emerald-600 dark:text-emerald-300">
                    Answer
                  </span>
                  {confidenceMap[activeCard.id] && (
                    <span className="font-mono text-[11px] uppercase text-slate-400">
                      Rated: {confidenceMap[activeCard.id]}
                    </span>
                  )}
                </div>

                <p className="my-auto text-center text-base font-medium leading-relaxed text-slate-900 dark:text-slate-100">
                  {activeCard.back}
                </p>

                <div className="text-center font-mono text-[11px] text-slate-500">
                  Rate recall below (`1` Again · `2` Good · `3` Easy)
                </div>
              </div>
            </motion.div>
          </div>

          {/* Controls & Confidence Rating */}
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
                className="rounded-xl border border-slate-300 p-2 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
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
                className="rounded-xl border border-slate-300 p-2 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                aria-label="Next card"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid w-full grid-cols-3 gap-2 sm:w-auto">
              <button
                type="button"
                onClick={() => handleRate("again")}
                className={cn(
                  "rounded-xl border px-4 py-2 font-mono text-xs font-semibold transition",
                  confidenceMap[activeCard.id] === "again"
                    ? "border-rose-500 bg-rose-500/20 text-rose-500"
                    : "border-rose-500/30 bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 dark:text-rose-300"
                )}
              >
                1 · Again
              </button>
              <button
                type="button"
                onClick={() => handleRate("good")}
                className={cn(
                  "rounded-xl border px-4 py-2 font-mono text-xs font-semibold transition",
                  confidenceMap[activeCard.id] === "good"
                    ? "border-cyan-500 bg-cyan-500/20 text-cyan-500"
                    : "border-cyan-500/30 bg-cyan-500/10 text-cyan-700 hover:bg-cyan-500/20 dark:text-cyan-300"
                )}
              >
                2 · Good
              </button>
              <button
                type="button"
                onClick={() => handleRate("easy")}
                className={cn(
                  "rounded-xl border px-4 py-2 font-mono text-xs font-semibold transition",
                  confidenceMap[activeCard.id] === "easy"
                    ? "border-emerald-500 bg-emerald-500/20 text-emerald-500"
                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                )}
              >
                3 · Easy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
