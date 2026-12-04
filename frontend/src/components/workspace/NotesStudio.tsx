"use client";

import { useState } from "react";
import { CheckCircle2, Download, Loader2, Sparkles, XCircle } from "lucide-react";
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
              className="inline-flex min-h-7 items-center rounded border border-secondary/35 bg-secondary-container px-2 py-0.5 font-mono text-[11px] font-medium text-secondary transition hover:opacity-80"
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
      <div className="flex flex-col gap-3 rounded-2xl border border-outline-variant bg-surface-container-low p-4">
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
                    "min-h-9 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition",
                    isSelected
                      ? "border-primary bg-primary-container text-on-primary"
                      : "border-outline-variant bg-surface-container text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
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
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-outline-variant bg-surface-container px-3 py-1.5 text-xs font-semibold text-on-surface transition hover:bg-surface-container-high"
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
            className="flex-1 rounded-xl border border-outline-variant bg-surface-container px-3 py-2 text-xs text-on-surface placeholder:text-on-surface-variant"
          />
          <button
            type="button"
            disabled={loading || !hasReadySources}
            onClick={() => handleGenerate(selectedMode)}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-primary-container px-4 py-2 text-xs font-semibold text-on-primary transition hover:opacity-90 disabled:cursor-not-allowed disabled:bg-surface-container-highest disabled:text-on-surface-variant disabled:opacity-80"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            <span>{notes?.mode === selectedMode ? "Regenerate Notes" : "Generate Notes"}</span>
          </button>
        </div>

        {error && (
          <p className="flex items-start gap-2 rounded-lg border border-error/30 bg-error-container p-2.5 text-xs text-error">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </p>
        )}
      </div>

      {!notes ? (
        <div className="rounded-2xl border border-dashed border-outline-variant p-10 text-center">
          <Sparkles className="mx-auto mb-3 h-7 w-7 text-primary" />
          <p className="text-sm font-semibold text-on-surface">No structured notes generated yet</p>
          <p className="mt-1 text-xs text-on-surface-variant">
            Select a study mode above and click Generate Notes to synthesize citation-backed notes.
          </p>
        </div>
      ) : (
        <article className="space-y-8 rounded-2xl border border-outline-variant bg-surface-container-low p-6 sm:p-8">
          <header className="border-b border-outline-variant pb-5">
            <div className="mb-2 flex items-center justify-between gap-2 font-mono text-xs text-secondary">
              <span>{notes.mode.replace("_", " ").toUpperCase()}</span>
              {activeArtifact && (
                <span className="text-on-surface-variant">
                  {activeArtifact.model_used} · {activeArtifact.prompt_version}
                </span>
              )}
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-on-surface">{notes.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">{notes.overview}</p>
          </header>

          <div className="space-y-7">
            {notes.sections.map((section, idx) => {
              const cleanHeading = section.heading.replace(/^\s*\d+[.):]\s+/, "");
              return (
              <section key={`${section.heading}-${idx}`} className="space-y-3">
                <h3 className="flex items-center gap-2 text-lg font-bold text-on-surface">
                  <span className="font-mono text-sm text-primary">
                    {String(idx + 1).padStart(2, "0")} ·
                  </span>
                  <span>{cleanHeading}</span>
                </h3>
                <p className="text-sm text-on-surface-variant">{section.summary}</p>
                <ul className="list-disc space-y-2.5 pl-4 text-sm leading-relaxed text-on-surface marker:text-primary">
                  {section.bullets.map((b, bIdx) => (
                    <li key={bIdx}>
                      <span>{b.point}</span>
                      {renderCitationBadges(b.citation_refs)}
                    </li>
                  ))}
                </ul>
              </section>
              );
            })}
          </div>

          {notes.key_terms.length > 0 && (
            <section className="space-y-3 border-t border-outline-variant pt-6">
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
                Key Concepts & Definitions
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {notes.key_terms.map((kt, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-outline-variant bg-surface-container p-3.5"
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-primary">{kt.term}</span>
                      {renderCitationBadges(kt.citation_refs)}
                    </div>
                    <p className="text-xs leading-relaxed text-on-surface-variant">{kt.definition}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {notes.exam_takeaways.length > 0 && (
            <section className="rounded-xl border border-tertiary/35 bg-tertiary-container p-5">
              <div className="mb-3 flex items-center gap-2 text-tertiary">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider">
                  High-Yield Exam Takeaways
                </h3>
              </div>
              <ul className="space-y-2 text-xs leading-relaxed text-on-surface">
                {notes.exam_takeaways.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="font-mono text-tertiary">{String(idx + 1).padStart(2, "0")}</span>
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
