"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, ListChecks, RotateCcw, X, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CitationChip } from "@/components/ui/citation-chip";
import { PaperCard } from "@/components/ui/paper-card";
import { generateQuiz, submitQuizAttempt } from "@/lib/api";
import type { CitationRef, McqQuizContent, QuizDifficulty, StudyArtifactRecord } from "@/lib/types";
import { cn } from "@/lib/utils";

interface QuizStudioProps {
  studySetId: string;
  artifacts: StudyArtifactRecord[];
  hasReadySources: boolean;
  onArtifactCreated: (artifact: StudyArtifactRecord) => void;
  onCitationClick: (citation: CitationRef) => void;
}

export function QuizStudio({
  studySetId,
  artifacts,
  hasReadySources,
  onArtifactCreated,
  onCitationClick,
}: QuizStudioProps) {
  const prefersReducedMotion = useReducedMotion();
  const [questionCount, setQuestionCount] = useState<5 | 10 | 15>(5);
  const [difficulty, setDifficulty] = useState<QuizDifficulty>("medium");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [retryMissedIds, setRetryMissedIds] = useState<string[] | null>(null);

  const quizArtifact = artifacts.find((a) => a.artifact_type === "quiz") || null;
  const quiz = quizArtifact ? (quizArtifact.content as McqQuizContent) : null;

  useEffect(() => {
    setAnswers({});
    setSubmitted(false);
    setRetryMissedIds(null);
  }, [quizArtifact?.id]);

  const allQuestions = quiz?.questions || [];
  const visibleQuestions = retryMissedIds
    ? allQuestions.filter((q) => retryMissedIds.includes(q.id))
    : allQuestions;

  const handleGenerate = async () => {
    setLoading(true);
    setError("");
    try {
      const created = await generateQuiz(studySetId, questionCount, difficulty);
      onArtifactCreated(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate MCQ quiz");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitQuiz = async () => {
    setSubmitted(true);
    if (quizArtifact) {
      submitQuizAttempt(studySetId, quizArtifact.id, answers).catch(() => null);
    }
  };

  const answeredCount = visibleQuestions.filter((q) => answers[q.id] !== undefined).length;
  const correctCount = visibleQuestions.filter((q) => answers[q.id] === q.correct_index).length;
  const missedIds = visibleQuestions
    .filter((q) => answers[q.id] !== q.correct_index)
    .map((q) => q.id);
  const progressRatio =
    visibleQuestions.length > 0 ? answeredCount / visibleQuestions.length : 0;
  const scorePct = Math.round((correctCount / Math.max(1, visibleQuestions.length)) * 100);

  return (
    <div className="mx-auto w-full max-w-[68ch] space-y-6">
      {/* Quiet Quiz Config Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="text-[13px] font-medium text-ink-muted">
              Questions
            </span>
            {([5, 10, 15] as const).map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => setQuestionCount(cnt)}
                className={cn(
                  "ll-touch-target h-[30px] rounded-[6px] border px-2.5 font-mono text-xs tabular-nums transition-colors",
                  questionCount === cnt
                    ? "border-line-strong bg-card font-medium text-ink shadow-paper-1"
                    : "border-transparent text-ink-muted hover:bg-sunken hover:text-ink"
                )}
              >
                {cnt}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[13px] font-medium text-ink-muted">
              Difficulty
            </span>
            {(["easy", "medium", "hard"] as const).map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setDifficulty(diff)}
                className={cn(
                  "ll-touch-target h-[30px] rounded-[6px] border px-2.5 font-mono text-xs capitalize transition-colors",
                  difficulty === diff
                    ? "border-line-strong bg-card font-medium text-ink shadow-paper-1"
                    : "border-transparent text-ink-muted hover:bg-sunken hover:text-ink"
                )}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>

        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={!hasReadySources}
          loading={loading}
          loadingLabel="Generating…"
          onClick={handleGenerate}
        >
          {quiz ? "New quiz" : "Generate quiz"}
        </Button>
      </div>

      {error && (
        <p className="flex items-start gap-2 rounded-[8px] border border-[var(--ll-error-border)] bg-[var(--ll-error-bg)] p-3 text-[13px] text-error">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
          <span>{error}</span>
        </p>
      )}

      {!quiz ? (
        <div className="rounded-[12px] border border-dashed border-line-strong bg-card p-12 text-center">
          <ListChecks className="mx-auto mb-3 h-5 w-5 text-ink-muted" strokeWidth={1.5} />
          <p className="font-display text-[20px] font-medium text-ink">No quiz generated yet</p>
          <p className="mt-1 text-sm text-ink-muted">
            Select question count and difficulty to start a diagnostic review.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* 2px Progress Rule */}
          <div className="h-[2px] w-full overflow-hidden bg-line">
            <div
              className="h-full origin-left bg-ink transition-transform duration-200 ease-[var(--ease-out)]"
              style={{ transform: `scaleX(${progressRatio})` }}
            />
          </div>

          {submitted && (
            <PaperCard padding="default" shadow={1}>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-baseline gap-4">
                  <span className="font-display text-[48px] font-medium leading-none tabular-nums text-ink">
                    {scorePct}%
                  </span>
                  <div>
                    <p className="text-sm font-medium text-ink-2">
                      Diagnostic score
                    </p>
                    <p className="mt-0.5 font-mono text-xs tabular-nums text-ink-2">
                      {correctCount} of {visibleQuestions.length} correct
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {missedIds.length > 0 && (
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setRetryMissedIds(missedIds);
                        setAnswers({});
                        setSubmitted(false);
                      }}
                    >
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>Retry {missedIds.length} missed</span>
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setRetryMissedIds(null);
                      setAnswers({});
                      setSubmitted(false);
                    }}
                  >
                    Reset quiz
                  </Button>
                </div>
              </div>
            </PaperCard>
          )}

          {visibleQuestions.map((q, qIdx) => {
            const selected = answers[q.id];
            const citMeta = quiz.source_map?.find((s) => s.ref === q.citation_ref);
            return (
              <PaperCard key={q.id} padding="default" shadow={1} className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-ink-muted tabular-nums">
                    Question {qIdx + 1} · {q.topic_tag}
                  </span>
                  <CitationChip
                    label={citMeta ? citMeta.locator : `Ref ${q.citation_ref}`}
                    citation={citMeta}
                    onInspectSource={onCitationClick}
                  />
                </div>

                <h3 className="font-display text-[22px] font-medium leading-[1.3] text-ink [text-wrap:balance]">
                  {q.question}
                </h3>

                <div className="space-y-2">
                  {q.options.map((opt, oIdx) => {
                    const isPicked = selected === oIdx;
                    const isCorrect = oIdx === q.correct_index;
                    const letter = String.fromCharCode(65 + oIdx);

                    let rowClasses =
                      "border-line bg-card text-ink hover:border-line-hover hover:bg-rail";
                    if (!submitted && isPicked) {
                      rowClasses = "border-ink bg-card shadow-paper-1";
                    } else if (submitted && isCorrect) {
                      rowClasses =
                        "border-[var(--ll-success-border)] bg-[var(--ll-success-bg)] text-ink";
                    } else if (submitted && isPicked && !isCorrect) {
                      rowClasses =
                        "border-[var(--ll-error-border)] bg-[var(--ll-error-bg)] text-ink";
                    }

                    return (
                      <div key={oIdx} className="space-y-1">
                        <button
                          type="button"
                          disabled={submitted}
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                          className={cn(
                            "flex min-h-[52px] w-full items-center justify-between gap-3 rounded-[10px] border px-4 py-2.5 text-left text-[15px] leading-[1.45] transition-colors duration-150",
                            rowClasses
                          )}
                        >
                          <span className="flex items-baseline gap-3">
                            <span
                              className={cn(
                                "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] border font-mono text-xs font-medium",
                                !submitted && isPicked
                                  ? "border-primary bg-primary text-primary-ink"
                                  : "border-line bg-sunken text-ink-muted"
                              )}
                            >
                              {letter}
                            </span>
                            <span>{opt}</span>
                          </span>

                          {submitted && isCorrect && (
                            <motion.span
                              initial={prefersReducedMotion ? false : { scale: 0.6, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                              className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-medium text-success"
                            >
                              <Check className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                              <span>Correct</span>
                            </motion.span>
                          )}
                          {submitted && isPicked && !isCorrect && (
                            <motion.span
                              initial={prefersReducedMotion ? false : { scale: 0.6, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                              className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-medium text-error"
                            >
                              <X className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                              <span>Incorrect</span>
                            </motion.span>
                          )}
                        </button>
                        {submitted && (
                          <p className="px-2 text-[13px] leading-relaxed text-ink-muted">
                            {q.option_rationales[oIdx]}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                <AnimatePresence initial={false}>
                  {submitted && (
                    <motion.div
                      initial={prefersReducedMotion ? { opacity: 1 } : { height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="rounded-[8px] border border-line border-l-[3px] border-l-ink bg-rail p-3.5 text-sm leading-relaxed text-ink-2">
                        <span className="font-medium text-ink-2">
                          Explanation ·{" "}
                        </span>
                        <span className="text-ink">{q.explanation}</span>
                        {citMeta && (
                          <CitationChip
                            label={`[${citMeta.ref}]`}
                            citation={citMeta}
                            onInspectSource={onCitationClick}
                          />
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </PaperCard>
            );
          })}

          {!submitted && visibleQuestions.length > 0 && (
            <div className="flex justify-end pb-12 lg:pb-0">
              <Button
                type="button"
                variant="primary"
                size="lg"
                disabled={answeredCount < visibleQuestions.length}
                onClick={handleSubmitQuiz}
              >
                Grade quiz ({answeredCount}/{visibleQuestions.length})
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
