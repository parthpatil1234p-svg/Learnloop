"use client";

import { useState } from "react";
import { Download, Loader2, ShieldCheck, Sparkles } from "lucide-react";
import { generateNotes } from "@/lib/api";
import { notesToMarkdown, triggerFileDownload } from "@/lib/export";
import type { CitationRef, NoteMode, StructuredNotesContent, StudyArtifactRecord } from "@/lib/types";
import { cn } from "@/lib/utils";

interface NotesStudioProps {
  studySetId: string;
  artifacts: StudyArtifactRecord[];
  hasReadySources: boolean;
  onArtifactCreated: (artifact: StudyArtifactRecord) => void;
  onCitationClick: (citation: CitationRef) => void;
}

const NOTE_MODES: { id: NoteMode; label: string }[] = [
  { id: "executive_summary", label: "Executive Summary" },
  { id: "structured_outline", label: "Structured Outline" },
  { id: "key_concepts", label: "Key Concepts" },
  { id: "eli5_cheatsheet", label: "ELI5 Cheat Sheet" },
];

export function NotesStudio({
  studySetId,
  artifacts,
  hasReadySources,
  onArtifactCreated,
  onCitationClick,
}: NotesStudioProps) {
  const [selectedMode, setSelectedMode] = useState<NoteMode>("structured_outline");
  const [focusTopic, setFocusTopic] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const noteArtifacts = artifacts.filter((a) => a.artifact_type === "notes");
  const activeArtifact =
    noteArtifacts.find((a) => a.variant === selectedMode) || noteArtifacts[0] || null;
  const notes = activeArtifact ? (activeArtifact.content as StructuredNotesContent) : null;

  const handleGenerate = async (modeToGenerate: NoteMode) => {
    setSelectedMode(modeToGenerate);
    setLoading(true);
    setError("");
    try {
      const created = await generateNotes(studySetId, modeToGenerate, focusTopic);
      onArtifactCreated(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate study notes");
    } finally {
      setLoading(false);
    }
  };

  const renderCitationBadges = (refs: number[]) => {
    if (!refs || refs.length === 0) return null;
    return (
      <span className="ml-1.5 inline-flex flex-wrap gap-1 align-middle">
        {refs.map((refNum) => {
          const meta = notes?.source_map?.find((m) => m.ref === refNum);
          return (
            <button
              key={refNum}
              type="button"
              title={meta ? `${meta.source_title} · ${meta.locator}` : `Source [${refNum}]`}
              onClick={() => meta && onCitationClick(meta)}
              className="inline-flex items-center rounded border border-cyan-500/35 bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[11px] font-medium text-cyan-700 transition hover:bg-cyan-500/25 dark:text-cyan-300"
            >
              [{refNum}]
            </button>
          );
        })}
      </span>
    );
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Mode Pills & Controls */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121826]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {NOTE_MODES.map((m) => {
              const isSelected = selectedMode === m.id;
              const isCached = noteArtifacts.some((a) => a.variant === m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMode(m.id)}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition",
                    isSelected
                      ? "border-indigo-500/50 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900 dark:border-slate-800 dark:bg-[#181f2e] dark:text-slate-400 dark:hover:text-white"
                  )}
                >
                  {m.label}
                  {isCached ? " •" : ""}
                </button>
              );
            })}
          </div>

          {notes && (
            <button
              type="button"
              onClick={() =>
                triggerFileDownload(
                  `${notes.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.md`,
                  notesToMarkdown(notes),
                  "text/markdown;charset=utf-8"
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export .MD</span>
            </button>
          )}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={focusTopic}
            onChange={(e) => setFocusTopic(e.target.value)}
            placeholder="Optional focus topic (e.g., Softmax scaling & causal masking)..."
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-[#181f2e] dark:text-white"
          />
          <button
            type="button"
            disabled={loading || !hasReadySources}
            onClick={() => handleGenerate(selectedMode)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            <span>{notes?.mode === selectedMode ? "Regenerate Notes" : "Generate Notes"}</span>
          </button>
        </div>

        {error && (
          <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-600 dark:text-rose-300">
            {error}
          </p>
        )}
      </div>

      {/* Rendered Notes Document */}
      {!notes ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center dark:border-slate-800">
          <Sparkles className="mx-auto mb-3 h-7 w-7 text-indigo-500" />
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            No structured notes generated yet
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Select a study mode above and click Generate Notes to synthesize citation-backed notes.
          </p>
        </div>
      ) : (
        <article className="space-y-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800/80 dark:bg-[#121826]">
          <header className="border-b border-slate-200 pb-5 dark:border-slate-800">
            <div className="mb-2 flex items-center justify-between gap-2 font-mono text-xs text-cyan-600 dark:text-cyan-400">
              <span>{notes.mode.replace("_", " ").toUpperCase()}</span>
              {activeArtifact && (
                <span className="text-slate-400">
                  {activeArtifact.model_used} · {activeArtifact.prompt_version}
                </span>
              )}
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {notes.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {notes.overview}
            </p>
          </header>

          <div className="space-y-7">
            {notes.sections.map((section, idx) => (
              <section key={`${section.heading}-${idx}`} className="space-y-3">
                <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                  <span className="font-mono text-sm text-indigo-500">
                    {String(idx + 1).padStart(2, "0")} ·
                  </span>
                  <span>{section.heading}</span>
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">{section.summary}</p>
                <ul className="space-y-2.5 pl-4 text-sm leading-relaxed text-slate-800 marker:text-indigo-500 list-disc dark:text-slate-200">
                  {section.bullets.map((b, bIdx) => (
                    <li key={bIdx}>
                      <span>{b.point}</span>
                      {renderCitationBadges(b.citation_refs)}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          {notes.key_terms.length > 0 && (
            <section className="space-y-3 border-t border-slate-200 pt-6 dark:border-slate-800">
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Key Concepts & Definitions
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {notes.key_terms.map((kt, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-[#181f2e]"
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-indigo-600 dark:text-indigo-300">
                        {kt.term}
                      </span>
                      {renderCitationBadges(kt.citation_refs)}
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {kt.definition}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {notes.exam_takeaways.length > 0 && (
            <section className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5">
              <div className="mb-3 flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider">
                  High-Yield Exam Takeaways
                </h3>
              </div>
              <ul className="space-y-2 text-xs leading-relaxed text-slate-800 dark:text-slate-200">
                {notes.exam_takeaways.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="font-mono text-emerald-600 dark:text-emerald-400">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>
      )}
    </div>
  );
}
