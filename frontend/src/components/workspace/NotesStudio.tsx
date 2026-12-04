"use client";

import { useState } from "react";
import { CheckCircle2, Download, FileText, Loader2, XCircle } from "lucide-react";
import { generateNotes } from "@/lib/api";
import { notesToMarkdown, triggerFileDownload } from "@/lib/export";
import { splitFormattedNoteSegments } from "@/lib/highlight";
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
  const keyTermStrings = notes?.key_terms?.map((kt) => kt.term) ?? [];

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

  const renderRichText = (text: string) => {
    const segments = splitFormattedNoteSegments(text, keyTermStrings);
    return segments.map((seg, idx) => {
      if (seg.kind === "highlight") {
        return (
          <mark key={idx} className="marker-highlight">
            {seg.text}
          </mark>
        );
      }
      if (seg.kind === "code") {
        return (
          <code
            key={idx}
            className="rounded-[4px] border border-outline-variant bg-surface-container-low px-1 py-0.5 font-mono text-[0.875em] text-on-surface"
          >
            {seg.text}
          </code>
        );
      }
      return <span key={idx}>{seg.text}</span>;
    });
  };

  const renderCitationBadges = (refs: number[]) => {
    if (!refs || refs.length === 0) return null;
    return (
      <span className="ml-1.5 inline-flex flex-wrap gap-1 align-baseline">
        {refs.map((refNum) => {
          const meta = notes?.source_map?.find((m) => m.ref === refNum);
          return (
            <button
              key={refNum}
              type="button"
              title={meta ? `${meta.source_title} · ${meta.locator}` : `Source [${refNum}]`}
              onClick={() => meta && onCitationClick(meta)}
              className="citation-chip inline-flex items-center px-1.5 py-0.5 transition"
            >
              [{refNum}]
            </button>
          );
        })}
      </span>
    );
  };

  return (
    <div className="mx-auto w-full max-w-[70ch] space-y-6">
      <div className="flex flex-col gap-3 rounded-[8px] border border-outline-variant bg-surface-container p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {NOTE_MODES.map((m) => {
            const isSelected = selectedMode === m.id;
            const isCached = noteArtifacts.some((a) => a.variant === m.id);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMode(m.id)}
                className={cn(
                  "min-h-9 rounded-[6px] border px-2.5 py-1.5 text-xs font-medium transition",
                  isSelected
                    ? "border-primary bg-primary-container text-on-primary"
                    : "border-outline-variant bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                )}
              >
                {m.label}
                {isCached ? " *" : ""}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={focusTopic}
            onChange={(e) => setFocusTopic(e.target.value)}
            placeholder="Optional focus topic (e.g., Softmax scaling & causal masking)..."
            className="min-h-10 flex-1 rounded-[6px] border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading || !hasReadySources}
              onClick={() => handleGenerate(selectedMode)}
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-[6px] border border-primary bg-primary-container px-3.5 py-2 text-xs font-medium text-on-primary transition hover:opacity-90 disabled:cursor-not-allowed disabled:border-outline-variant disabled:bg-surface-container-highest disabled:text-on-surface-variant sm:flex-none"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
              ) : (
                <FileText className="h-3.5 w-3.5" strokeWidth={1.5} />
              )}
              <span>{notes?.mode === selectedMode ? "Regenerate Notes" : "Generate Notes"}</span>
            </button>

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
                className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-[6px] border border-outline-variant bg-surface-container-low px-3 py-2 text-xs font-medium text-on-surface transition hover:bg-surface-container-high"
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Export .MD</span>
              </button>
            )}
          </div>
        </div>

        {error && (
          <p className="flex items-start gap-2 rounded-[6px] border border-error/40 bg-error-container p-2.5 text-xs text-error">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span>{error}</span>
          </p>
        )}
      </div>

      {!notes ? (
        <div className="rounded-[8px] border border-dashed border-outline-variant bg-surface-container p-10 text-center">
          <FileText className="mx-auto mb-3 h-6 w-6 text-on-surface-variant" strokeWidth={1.5} />
          <p className="font-serif text-lg font-semibold text-on-surface">
            No structured notes generated yet
          </p>
          <p className="mt-1 text-sm text-on-surface-variant">
            Select a study format above and click Generate Notes to synthesize citation-backed notes.
          </p>
        </div>
      ) : (
        <article className="space-y-8 rounded-[8px] border border-outline-variant bg-surface-container p-6 sm:p-9">
          <header className="border-b border-outline-variant pb-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-secondary">
              <span>{notes.mode.replace("_", " ").toUpperCase()}</span>
              {activeArtifact && (
                <span className="text-on-surface-variant">
                  {activeArtifact.model_used} · {activeArtifact.prompt_version}
                </span>
              )}
            </div>
            <h2 className="font-serif text-[1.75rem] font-semibold leading-[1.2] tracking-[-0.015em] text-on-surface sm:text-[2rem]">
              {notes.title}
            </h2>
            <p className="mt-3 text-[16px] leading-[1.65] text-on-surface-variant">
              {renderRichText(notes.overview)}
            </p>
          </header>

          <div className="space-y-8">
            {notes.sections.map((section, idx) => {
              const cleanHeading = section.heading.replace(/^\s*\d+[.):]\s+/, "");
              return (
                <section key={`${section.heading}-${idx}`} className="space-y-3">
                  <h3 className="flex items-baseline gap-2.5 font-serif text-[1.25rem] font-semibold leading-[1.3] text-on-surface sm:text-[1.375rem]">
                    <span className="font-mono text-sm font-medium text-secondary">
                      {String(idx + 1).padStart(2, "0")}.
                    </span>
                    <span>{cleanHeading}</span>
                  </h3>
                  <p className="text-[16px] leading-[1.65] text-on-surface-variant">
                    {renderRichText(section.summary)}
                  </p>
                  <ul className="list-disc space-y-2.5 pl-5 text-[16px] leading-[1.65] text-on-surface marker:text-on-surface-variant">
                    {section.bullets.map((b, bIdx) => (
                      <li key={bIdx}>
                        <span>{renderRichText(b.point)}</span>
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
              <h3 className="font-mono text-xs font-medium uppercase tracking-wider text-on-surface-variant">
                Key Concepts & Definitions
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {notes.key_terms.map((kt, idx) => (
                  <div
                    key={idx}
                    className="rounded-[6px] border border-outline-variant bg-surface-container-lowest p-4"
                  >
                    <div className="mb-1.5 flex items-start justify-between gap-2">
                      <mark className="marker-highlight text-sm">{kt.term}</mark>
                      {renderCitationBadges(kt.citation_refs)}
                    </div>
                    <p className="text-sm leading-[1.6] text-on-surface-variant">
                      {renderRichText(kt.definition)}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {notes.exam_takeaways.length > 0 && (
            <section className="rounded-[6px] border border-outline-variant border-l-[3px] border-l-tertiary bg-surface-container-low p-5">
              <div className="mb-3 flex items-center gap-2 text-tertiary">
                <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                <h3 className="font-mono text-xs font-medium uppercase tracking-wider">
                  High-Yield Exam Takeaways
                </h3>
              </div>
              <ul className="space-y-2.5 text-[15px] leading-[1.6] text-on-surface">
                {notes.exam_takeaways.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="font-mono text-xs font-medium text-tertiary">
                      {String(idx + 1).padStart(2, "0")}.
                    </span>
                    <span>{renderRichText(tip)}</span>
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
