"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Film,
  Loader2,
  Plus,
  Presentation,
  Trash2,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import { useDialogDismiss } from "@/hooks/useDialogDismiss";
import { deleteSource, ingestFileSource, ingestTextSource, ingestYouTubeSource } from "@/lib/api";
import type { SourceItem } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SourcesRailProps {
  studySetId: string;
  isDemo: boolean;
  sources: SourceItem[];
  highlightedSourceTitle?: string | null;
  onSourcesChanged: () => Promise<void>;
}

export function SourcesRail({
  studySetId,
  isDemo,
  sources,
  highlightedSourceTitle,
  onSourcesChanged,
}: SourcesRailProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [tab, setTab] = useState<"youtube" | "file" | "text">("youtube");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [textTitle, setTextTitle] = useState("");
  const [textBody, setTextBody] = useState("");
  const [completingSourceId, setCompletingSourceId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleBackdropClick = useDialogDismiss(modalOpen, () => setModalOpen(false));

  const openTranscriptCompletion = (src: SourceItem) => {
    setCompletingSourceId(src.id);
    setTextTitle(src.title);
    setTextBody("");
    setTab("text");
    setError("");
    setModalOpen(true);
  };

  const handleYouTubeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!youtubeUrl.trim()) return;
    setBusy(true);
    setError("");
    try {
      const created = await ingestYouTubeSource(studySetId, youtubeUrl.trim());
      setYoutubeUrl("");
      await onSourcesChanged();
      if (created.status === "needs_transcript") {
        openTranscriptCompletion(created);
      } else {
        setModalOpen(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to ingest YouTube link");
    } finally {
      setBusy(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    setBusy(true);
    setError("");
    try {
      await ingestFileSource(studySetId, file);
      await onSourcesChanged();
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to process document");
    } finally {
      setBusy(false);
    }
  };

  const handleTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (textBody.trim().length < 30) {
      setError("Please paste at least 30 characters of study material.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await ingestTextSource(
        studySetId,
        textTitle.trim() || "Pasted Study Notes",
        textBody.trim(),
        completingSourceId || undefined
      );
      setCompletingSourceId(null);
      setTextTitle("");
      setTextBody("");
      await onSourcesChanged();
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to ingest pasted content");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (sourceId: string) => {
    if (isDemo) return;
    await deleteSource(studySetId, sourceId);
    await onSourcesChanged();
  };

  const renderIcon = (type: SourceItem["source_type"]) => {
    if (type === "youtube") return <Film className="h-4 w-4 text-secondary" />;
    if (type === "pptx") return <Presentation className="h-4 w-4 text-primary" />;
    return <FileText className="h-4 w-4 text-tertiary" />;
  };

  return (
    <aside className="flex h-full flex-col justify-between bg-surface-container-low lg:border-r lg:border-outline-variant">
      <div className="flex-1 overflow-y-auto p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
              Sources
            </h2>
            <span className="rounded bg-surface-container-high px-1.5 py-0.5 font-mono text-[11px] text-on-surface">
              {sources.length}
            </span>
          </div>
          {isDemo && (
            <span className="rounded-full border border-primary/30 bg-primary-container/15 px-2 py-0.5 font-mono text-[10px] text-primary">
              DEMO
            </span>
          )}
        </div>

        <div className="space-y-2.5">
          {sources.map((src, idx) => {
            const isHighlighted =
              highlightedSourceTitle &&
              src.title.toLowerCase().includes(highlightedSourceTitle.toLowerCase().slice(0, 16));
            return (
              <div
                key={src.id}
                className={cn(
                  "group rounded-xl border p-3 transition-all",
                  isHighlighted
                    ? "border-secondary bg-secondary-container ring-2 ring-secondary/50"
                    : "border-outline-variant bg-surface-container hover:bg-surface-container-high"
                )}
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {renderIcon(src.source_type)}
                    <span className="font-mono text-[10px] uppercase tracking-wider text-on-surface-variant">
                      {src.source_type}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {src.status === "ready" ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-tertiary/30 bg-tertiary-container px-2 py-0.5 font-mono text-[10px] text-tertiary">
                        <CheckCircle2 className="h-3 w-3 shrink-0" />
                        Ready
                      </span>
                    ) : src.status === "failed" ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-error/30 bg-error-container px-2 py-0.5 font-mono text-[10px] text-error">
                        <XCircle className="h-3 w-3 shrink-0" />
                        Failed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-warning/30 bg-warning-container px-2 py-0.5 font-mono text-[10px] text-warning">
                        <AlertTriangle className="h-3 w-3 shrink-0" />
                        {src.status === "needs_transcript" ? "Transcript Needed" : src.status}
                      </span>
                    )}
                    {!isDemo && (
                      <button
                        type="button"
                        onClick={() => handleDelete(src.id)}
                        aria-label={`Remove ${src.title}`}
                        className="rounded p-0.5 text-on-surface-variant opacity-0 transition hover:text-error group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="line-clamp-2 text-xs font-semibold leading-snug text-on-surface">
                  {src.title}
                </p>

                <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-on-surface-variant">
                  <span>Source #{idx + 1}</span>
                  <span>~{src.token_estimate.toLocaleString()} tokens</span>
                </div>

                {src.status === "needs_transcript" && (
                  <button
                    type="button"
                    onClick={() => openTranscriptCompletion(src)}
                    className="mt-2.5 w-full rounded-lg border border-warning/40 bg-warning-container py-1.5 text-xs font-medium text-warning transition hover:opacity-90"
                  >
                    Paste Transcript / .SRT
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="border-t border-outline-variant p-4">
        <button
          type="button"
          disabled={isDemo}
          onClick={() => {
            setCompletingSourceId(null);
            setError("");
            setModalOpen(true);
          }}
          title={
            isDemo
              ? "Demo set is read-only — create a new Study Set from Home to upload your own"
              : "Add YouTube, PDF, PPTX, DOCX, or text"
          }
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-outline-variant bg-surface-container px-4 py-2.5 text-xs font-semibold text-on-surface transition hover:bg-surface-container-high disabled:cursor-not-allowed disabled:bg-surface-container-highest disabled:text-on-surface-variant disabled:opacity-80"
        >
          <Plus className="h-4 w-4 text-primary" />
          <span>{isDemo ? "Demo Sources Locked" : "Add Study Source"}</span>
        </button>
      </div>

      {modalOpen && (
        <div
          onClick={handleBackdropClick}
          className="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Add study source"
        >
          <div className="w-full max-w-lg rounded-2xl border border-outline-variant bg-surface-container-low p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-on-surface">
                {completingSourceId ? "Complete YouTube Transcript" : "Add Educational Source"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!completingSourceId && (
              <div className="mb-4 grid grid-cols-3 gap-1 rounded-xl bg-surface-container-lowest p-1">
                {(["youtube", "file", "text"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setTab(t);
                      setError("");
                    }}
                    className={cn(
                      "rounded-lg py-2 text-xs font-semibold capitalize transition",
                      tab === t
                        ? "bg-surface-container-highest text-on-surface shadow-sm"
                        : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                    )}
                  >
                    {t === "youtube" ? "YouTube URL" : t === "file" ? "Upload File" : "Paste Notes"}
                  </button>
                ))}
              </div>
            )}

            {error && (
              <p className="mb-3 flex items-start gap-2 rounded-xl border border-error/30 bg-error-container p-3 text-xs text-error">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </p>
            )}

            {tab === "youtube" && (
              <form onSubmit={handleYouTubeSubmit} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-on-surface-variant">
                    YouTube Lecture Link
                  </label>
                  <input
                    type="url"
                    required
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full rounded-xl border border-outline-variant bg-surface-container px-3 py-2.5 font-mono text-xs text-on-surface placeholder:text-on-surface-variant"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-container py-2.5 text-sm font-semibold text-on-primary transition hover:opacity-90 disabled:opacity-60"
                >
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{busy ? "Extracting Captions…" : "Ingest YouTube Lecture"}</span>
                </button>
              </form>
            )}

            {tab === "file" && (
              <div className="space-y-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.pptx,.docx,.txt,.md,.srt,.vtt"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileUpload(f);
                  }}
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-outline-variant bg-surface-container px-6 py-10 text-center transition hover:border-primary hover:bg-surface-container-high"
                >
                  {busy ? (
                    <Loader2 className="mb-2 h-7 w-7 animate-spin text-primary" />
                  ) : (
                    <Upload className="mb-2 h-7 w-7 text-primary" />
                  )}
                  <span className="text-sm font-semibold text-on-surface">
                    {busy ? "Parsing & Indexing Chunks…" : "Select PDF, PPTX, DOCX, TXT, or SRT/VTT"}
                  </span>
                  <span className="mt-1 font-mono text-xs text-on-surface-variant">
                    Max 15 MB · Auto Gemini OCR fallback for scanned PDFs
                  </span>
                </button>
              </div>
            )}

            {tab === "text" && (
              <form onSubmit={handleTextSubmit} className="space-y-3">
                {completingSourceId && (
                  <p className="flex items-start gap-2 rounded-xl border border-warning/30 bg-warning-container p-2.5 text-xs text-warning">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      YouTube blocked automated fetching from the cloud worker. Paste the video transcript below to finish indexing!
                    </span>
                  </p>
                )}
                <input
                  type="text"
                  value={textTitle}
                  onChange={(e) => setTextTitle(e.target.value)}
                  placeholder="Source Title (e.g., Week 4 Lecture Transcript)"
                  className="w-full rounded-xl border border-outline-variant bg-surface-container px-3 py-2 text-xs text-on-surface placeholder:text-on-surface-variant"
                />
                <textarea
                  rows={6}
                  required
                  value={textBody}
                  onChange={(e) => setTextBody(e.target.value)}
                  placeholder="Paste lecture transcript, textbook chapter, or notes here..."
                  className="w-full rounded-xl border border-outline-variant bg-surface-container p-3 text-xs text-on-surface placeholder:text-on-surface-variant"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-container py-2.5 text-sm font-semibold text-on-primary transition hover:opacity-90 disabled:opacity-60"
                >
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{busy ? "Indexing Text…" : "Save & Index Study Material"}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
