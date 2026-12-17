"use client";

import { FileText, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CitationChip } from "@/components/ui/citation-chip";
import { PaperCard } from "@/components/ui/paper-card";
import { splitFormattedNoteSegments } from "@/lib/highlight";
import type {
  CitationRef,
  NoteMode,
  SourceItem,
  StructuredNotesContent,
  StudyArtifactRecord,
} from "@/lib/types";
import { cn } from "@/lib/utils";

interface NotesStudioProps {
  notes: StructuredNotesContent | null;
  activeArtifact: StudyArtifactRecord | null;
  selectedMode: NoteMode;
  sources: SourceItem[];
  loading: boolean;
  error: string;
  hasReadySources: boolean;
  onGenerate: () => void;
  onCitationClick: (citation: CitationRef) => void;
}

function formatUpdatedRelative(iso?: string): string {
  if (!iso) return "sample snapshot";
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "saved";
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function NotesSkeleton() {
  return (
    <div aria-busy="true" aria-label="Generating study notes" className="min-h-[420px] space-y-6">
      <div className="space-y-3 border-b border-line pb-5">
        <div className="ll-skeleton h-8 w-3/4 rounded-[6px]" />
        <div className="ll-skeleton h-3.5 w-1/2 rounded-[6px]" />
        <div className="ll-skeleton h-4 w-full rounded-[6px]" />
        <div className="ll-skeleton h-4 w-5/6 rounded-[6px]" />
      </div>
      <div className="space-y-3">
        <div className="ll-skeleton h-6 w-2/5 rounded-[6px]" />
        <div className="ll-skeleton h-4 w-full rounded-[6px]" />
        <div className="ll-skeleton h-4 w-11/12 rounded-[6px]" />
        <div className="ll-skeleton h-4 w-4/5 rounded-[6px]" />
      </div>
    </div>
  );
}

export function NotesStudio({
  notes,
  activeArtifact,
  selectedMode,
  sources,
  loading,
  error,
  hasReadySources,
  onGenerate,
  onCitationClick,
}: NotesStudioProps) {
  const keyTermStrings = notes?.key_terms?.map((kt) => kt.term) ?? [];

  const renderRichText = (text: string) => {
    const segments = splitFormattedNoteSegments(text, keyTermStrings);
    return segments.map((seg, idx) => {
      if (seg.kind === "highlight") {
        return (
          <mark key={idx} className="ll-mark">
            {seg.text}
          </mark>
        );
      }
      if (seg.kind === "code") {
        return (
          <code
            key={idx}
            className="rounded-[4px] border border-line bg-sunken px-1.5 py-0.5 font-mono text-[0.875em] text-ink"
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
      <span className="ml-1 inline-flex flex-wrap items-baseline">
        {refs.map((refNum) => {
          const meta = notes?.source_map?.find((m) => m.ref === refNum);
          return (
            <CitationChip
              key={refNum}
              label={`[${refNum}]`}
              citation={meta}
              onInspectSource={onCitationClick}
            />
          );
        })}
      </span>
    );
  };

  const sourceTypeLabel =
    sources.length > 0
      ? Array.from(new Set(sources.map((s) => s.source_type))).join(" + ")
      : "notebook";
  const citationCount = notes?.source_map?.length ?? 0;

  return (
    <div className="mx-auto w-full max-w-[68ch] space-y-6">
      {error && (
        <div className="flex items-start gap-2 rounded-[8px] border border-[var(--ll-error-border)] bg-[var(--ll-error-bg)] p-3 text-[13px] text-error">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
          <span>{error}</span>
        </div>
      )}

      {loading && !notes ? (
        <NotesSkeleton />
      ) : !notes ? (
        <div className="rounded-[12px] border border-dashed border-line-strong bg-card p-10 text-center">
          <FileText className="mx-auto mb-3 h-5 w-5 text-ink-muted" strokeWidth={1.5} />
          <h1 className="font-display text-[22px] font-medium text-ink">
            No {selectedMode.replace("_", " ")} notes yet
          </h1>
          <p className="mx-auto mt-1 max-w-[44ch] text-sm text-ink-muted">
            Synthesize citation-backed notes from your indexed study sources.
          </p>
          <Button
            type="button"
            variant="primary"
            size="md"
            disabled={!hasReadySources}
            loading={loading}
            loadingLabel="Generating…"
            onClick={onGenerate}
            className="mt-5"
          >
            Generate notes
          </Button>
        </div>
      ) : (
        <article
          className={cn(
            "ll-prose min-h-[420px] space-y-8 transition-opacity duration-200 ease-[var(--ease-out)]",
            loading ? "opacity-50" : "opacity-100"
          )}
        >
          {/* Note Header — single mono meta line, zero pills, zero inline model names */}
          <header className="border-b border-line pb-6">
            <h1 className="font-display text-[1.75rem] font-medium leading-[1.15] tracking-[-0.015em] text-ink [text-wrap:balance] sm:text-[2rem]">
              {notes.title}
            </h1>
            <p className="mt-2 font-mono text-[12px] text-ink-muted tabular-nums">
              {sourceTypeLabel} · {sources.length} {sources.length === 1 ? "source" : "sources"} ·{" "}
              {citationCount} {citationCount === 1 ? "citation" : "citations"} · updated{" "}
              {formatUpdatedRelative(activeArtifact?.created_at)}
            </p>
            <p className="mt-4 font-display text-[1.0625rem] leading-[1.7] text-ink-2 [text-wrap:pretty] sm:text-[1.125rem]">
              {renderRichText(notes.overview)}
            </p>
          </header>

          {/* Sections */}
          <div className="space-y-8">
            {notes.sections.map((section, idx) => {
              const cleanHeading = section.heading.replace(/^\s*\d+[.):]\s+/, "");
              return (
                <section key={`${section.heading}-${idx}`} className="space-y-3">
                  <h2 className="flex items-baseline gap-2.5 font-display text-[1.5rem] font-medium leading-[1.25] tracking-[-0.01em] text-ink [text-wrap:balance]">
                    <span className="font-mono text-sm font-medium tabular-nums text-cite">
                      {String(idx + 1).padStart(2, "0")}.
                    </span>
                    <span>{cleanHeading}</span>
                  </h2>
                  <p className="font-display text-[1.0625rem] leading-[1.7] text-ink-2 [text-wrap:pretty] sm:text-[1.125rem]">
                    {renderRichText(section.summary)}
                  </p>
                  <ul className="list-disc space-y-2.5 pl-5 font-display text-[1.0625rem] leading-[1.7] text-ink marker:text-ink-muted sm:text-[1.125rem]">
                    {section.bullets.map((b, bIdx) => (
                      <li key={bIdx} className="[text-wrap:pretty]">
                        <span>{renderRichText(b.point)}</span>
                        {renderCitationBadges(b.citation_refs)}
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>

          {/* Key Terms */}
          {notes.key_terms.length > 0 && (
            <section className="space-y-4 border-t border-line pt-6">
              <h2 className="font-display text-[20px] font-medium text-ink">
                Key concepts & definitions
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {notes.key_terms.map((kt, idx) => (
                  <PaperCard key={idx} padding="compact" shadow={1}>
                    <div className="mb-1.5 flex items-start justify-between gap-2">
                      <mark className="ll-mark text-[15px] font-medium">{kt.term}</mark>
                      {renderCitationBadges(kt.citation_refs)}
                    </div>
                    <p className="text-[15px] leading-[1.5] text-ink-2">
                      {renderRichText(kt.definition)}
                    </p>
                  </PaperCard>
                ))}
              </div>
            </section>
          )}

          {/* Exam Takeaways */}
          {notes.exam_takeaways.length > 0 && (
            <section className="rounded-[12px] border border-line border-l-[3px] border-l-ink bg-rail p-5">
              <h2 className="mb-3 font-display text-[18px] font-medium text-ink">
                Exam takeaways
              </h2>
              <ul className="space-y-2.5 text-[15px] leading-[1.55] text-ink">
                {notes.exam_takeaways.map((tip, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="font-mono text-xs font-medium tabular-nums text-ink-muted">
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
