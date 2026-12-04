"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ListChecks, Loader2, RotateCcw, XCircle } from "lucide-react";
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

  const correctCount = visibleQuestions.filter((q) => answers[q.id] === q.correct_index).length;
  const missedIds = visibleQuestions
    .filter((q) => answers[q.id] !== q.correct_index)
    .map((q) => q.id);

  return (
    <div className="mx-auto w-full max-w-[70ch] space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-outline-variant bg-surface-container p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-xs text-on-surface-variant">Questions:</span>
            {([5, 10, 15] as const).map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => setQuestionCount(cnt)}
                className={cn(
                  "min-h-9 rounded-[6px] border px-3 py-1.5 font-mono text-xs font-medium transition",
                  questionCount === cnt
                    ? "border-primary bg-primary-container text-on-primary"
                    : "border-outline-variant bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                )}
              >
                {cnt}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="font-mono text-xs text-on-surface-variant">Difficulty:</span>
            {(["easy", "medium", "hard"] as const).map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setDifficulty(diff)}
                className={cn(
                  "min-h-9 rounded-[6px] border px-3 py-1.5 font-mono text-xs font-medium capitalize transition",
                  difficulty === diff
                    ? "border-primary bg-primary-container text-on-primary"
                    : "border-outline-variant bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                )}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          disabled={loading || !hasReadySources}
          onClick={handleGenerate}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-[6px] border border-primary bg-primary-container px-4 py-1.5 text-xs font-medium text-on-primary transition hover:opacity-90 disabled:cursor-not-allowed disabled:border-outline-variant disabled:bg-surface-container-highest disabled:text-on-surface-variant"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
          ) : (
            <ListChecks className="h-3.5 w-3.5" strokeWidth={1.5} />
          )}
          <span>{quiz ? "New Quiz" : "Generate Quiz"}</span>
        </button>
      </div>

      {error && (
        <p className="flex items-start gap-2 rounded-[6px] border border-error/40 bg-error-container p-3 text-xs text-error">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
          <span>{error}</span>
        </p>
      )}

      {!quiz ? (
        <div className="rounded-[8px] border border-dashed border-outline-variant bg-surface-container p-12 text-center">
          <ListChecks className="mx-auto mb-3 h-6 w-6 text-on-surface-variant" strokeWidth={1.5} />
          <p className="font-serif text-lg font-semibold text-on-surface">No quiz generated yet</p>
          <p className="mt-1 text-sm text-on-surface-variant">
            Configure question count and difficulty above to build a diagnostic MCQ quiz.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {submitted && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-tertiary/45 bg-tertiary-container p-4">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-tertiary">
                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  Diagnostic Score
                </p>
                <p className="mt-0.5 font-serif text-2xl font-semibold text-on-surface">
                  {correctCount} / {visibleQuestions.length} Correct (
                  {Math.round((correctCount / Math.max(1, visibleQuestions.length)) * 100)}%)
                </p>
              </div>
              <div className="flex items-center gap-2">
                {missedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setRetryMissedIds(missedIds);
                      setAnswers({});
                      setSubmitted(false);
                    }}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-[6px] border border-primary bg-primary-container px-3.5 py-2 text-xs font-medium text-on-primary transition hover:opacity-90"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>Retry {missedIds.length} Missed</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setRetryMissedIds(null);
                    setAnswers({});
                    setSubmitted(false);
                  }}
                  className="min-h-10 rounded-[6px] border border-outline-variant bg-surface-container px-3.5 py-2 text-xs font-medium text-on-surface transition hover:bg-surface-container-high"
                >
                  Reset Full Quiz
                </button>
              </div>
            </div>
          )}

          {visibleQuestions.map((q, qIdx) => {
            const selected = answers[q.id];
            const citMeta = quiz.source_map?.find((s) => s.ref === q.citation_ref);
            return (
              <div
                key={q.id}
                className="space-y-4 rounded-[8px] border border-outline-variant bg-surface-container p-5 sm:p-6"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-[4px] border border-outline-variant bg-surface-container-low px-2 py-0.5 font-mono text-[11px] text-on-surface-variant">
                    Q{qIdx + 1} · {q.topic_tag}
                  </span>
                  <button
                    type="button"
                    onClick={() => citMeta && onCitationClick(citMeta)}
                    className="citation-chip inline-flex items-center px-2 py-0.5 transition"
                  >
                    [{citMeta ? citMeta.locator : `Ref ${q.citation_ref}`}]
                  </button>
                </div>

                <h3 className="font-serif text-lg font-semibold leading-[1.4] text-on-surface sm:text-xl">
                  {q.question}
                </h3>

                <div className="space-y-2">
                  {q.options.map((opt, oIdx) => {
                    const isPicked = selected === oIdx;
                    const isCorrect = oIdx === q.correct_index;
                    const letter = String.fromCharCode(65 + oIdx);

                    let optionStyle =
                      "border-outline-variant bg-surface-container text-on-surface hover:bg-surface-container-high";
                    if (!submitted && isPicked) {
                      optionStyle = "border-primary bg-surface-container-low text-on-surface";
                    } else if (submitted && isCorrect) {
                      optionStyle = "border-tertiary bg-tertiary-container text-on-surface";
                    } else if (submitted && isPicked && !isCorrect) {
                      optionStyle = "border-error bg-error-container text-on-surface";
                    }

                    return (
                      <div key={oIdx} className="space-y-1">
                        <button
                          type="button"
                          disabled={submitted}
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                          className={cn(
                            "flex w-full items-center justify-between gap-3 rounded-[6px] border px-4 py-2.5 text-left text-[15px] leading-[1.5] transition",
                            optionStyle
                          )}
                        >
                          <span className="flex items-baseline gap-2.5">
                            <span
                              className={cn(
                                "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border font-mono text-xs font-medium",
                                !submitted && isPicked
                                  ? "border-primary bg-primary-container text-on-primary"
                                  : "border-outline-variant bg-surface-container-low text-on-surface-variant"
                              )}
                            >
                              {letter}
                            </span>
                            <span>{opt}</span>
                          </span>

                          {submitted && isCorrect && (
                            <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-medium text-tertiary">
                              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                              <span>Correct</span>
                            </span>
                          )}
                          {submitted && isPicked && !isCorrect && (
                            <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-medium text-error">
                              <XCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                              <span>Incorrect</span>
                            </span>
                          )}
                        </button>
                        {submitted && (
                          <p className="px-2 text-sm leading-relaxed text-on-surface-variant">
                            {q.option_rationales[oIdx]}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {submitted && (
                  <div className="rounded-[6px] border border-outline-variant border-l-[3px] border-l-tertiary bg-surface-container-low p-3.5 text-sm leading-[1.6] text-on-surface-variant">
                    <span className="mr-1.5 inline-flex items-center gap-1 font-medium text-tertiary">
                      <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                      <span>Synthesis:</span>
                    </span>
                    <span className="text-on-surface">{q.explanation}</span>
                  </div>
                )}
              </div>
            );
          })}

          {!submitted && visibleQuestions.length > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                disabled={Object.keys(answers).length < visibleQuestions.length}
                onClick={handleSubmitQuiz}
                className="min-h-11 rounded-[6px] border border-primary bg-primary-container px-5 py-2.5 text-sm font-medium text-on-primary transition hover:opacity-90 disabled:cursor-not-allowed disabled:border-outline-variant disabled:bg-surface-container-highest disabled:text-on-surface-variant"
              >
                Grade Quiz ({Object.keys(answers).length}/{visibleQuestions.length} answered)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
