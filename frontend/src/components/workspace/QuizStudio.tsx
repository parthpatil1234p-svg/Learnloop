"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, RotateCcw, Sparkles, XCircle } from "lucide-react";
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
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121826]">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-xs text-slate-500">Questions:</span>
            {([5, 10, 15] as const).map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => setQuestionCount(cnt)}
                className={cn(
                  "rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition",
                  questionCount === cnt
                    ? "border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300"
                    : "border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400"
                )}
              >
                {cnt}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="font-mono text-xs text-slate-500">Difficulty:</span>
            {(["easy", "medium", "hard"] as const).map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setDifficulty(diff)}
                className={cn(
                  "rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold capitalize transition",
                  difficulty === diff
                    ? "border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300"
                    : "border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400"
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
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          <span>{quiz ? "New Quiz" : "Generate Quiz"}</span>
        </button>
      </div>

      {error && (
        <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-300">
          {error}
        </p>
      )}

      {!quiz ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center dark:border-slate-800">
          <Sparkles className="mx-auto mb-3 h-7 w-7 text-indigo-500" />
          <p className="text-sm font-semibold text-slate-900 dark:text-white">No quiz generated yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Configure count & difficulty above to generate a diagnostic MCQ quiz with per-option rationales.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {submitted && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Diagnostic Score
                </p>
                <p className="text-xl font-bold text-slate-900 dark:text-white">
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
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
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
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#181f2e] dark:text-slate-200"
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
                className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121826]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 font-mono text-[11px] text-indigo-600 dark:text-indigo-300">
                    Q{qIdx + 1} · {q.topic_tag}
                  </span>
                  <button
                    type="button"
                    onClick={() => citMeta && onCitationClick(citMeta)}
                    className="rounded border border-cyan-500/30 bg-cyan-500/15 px-2 py-0.5 font-mono text-[11px] text-cyan-700 dark:text-cyan-300"
                  >
                    [{citMeta ? citMeta.locator : `Ref ${q.citation_ref}`}]
                  </button>
                </div>

                <h3 className="text-sm font-semibold leading-relaxed text-slate-900 dark:text-white">
                  {q.question}
                </h3>

                <div className="space-y-2">
                  {q.options.map((opt, oIdx) => {
                    const isPicked = selected === oIdx;
                    const isCorrect = oIdx === q.correct_index;
                    const letter = String.fromCharCode(65 + oIdx);

                    let optionStyle =
                      "border-slate-200 bg-slate-50 text-slate-800 hover:border-indigo-400 dark:border-slate-800 dark:bg-[#181f2e] dark:text-slate-200";
                    if (!submitted && isPicked) {
                      optionStyle = "border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-200";
                    } else if (submitted && isCorrect) {
                      optionStyle = "border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-200";
                    } else if (submitted && isPicked && !isCorrect) {
                      optionStyle = "border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-200";
                    }

                    return (
                      <div key={oIdx} className="space-y-1">
                        <button
                          type="button"
                          disabled={submitted}
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                          className={cn(
                            "flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left text-xs font-medium transition",
                            optionStyle
                          )}
                        >
                          <span>
                            <span className="mr-2 font-mono font-bold">{letter}.</span>
                            {opt}
                          </span>
                          {submitted && isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />}
                          {submitted && isPicked && !isCorrect && (
                            <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                          )}
                        </button>
                        {submitted && (
                          <p className="px-2 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                            {q.option_rationales[oIdx]}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {submitted && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-[#0a0e17] dark:text-slate-300">
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">Synthesis: </span>
                    {q.explanation}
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
                className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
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
