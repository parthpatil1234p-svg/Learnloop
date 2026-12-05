"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
import { useModalDialog } from "@/hooks/useDialogDismiss";
import { deleteSource, ingestFileSource, ingestTextSource, ingestYouTubeSource } from "@/lib/api";
import type { SourceItem } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SourcesRailProps {
  studySetId: string;
  isDemo: boolean;
  sources: SourceItem[];
  highlightedSourceTitle?: string | null;
  completeSourceRequest?: { id: string; nonce: number } | null;
  onSourcesChanged: () => Promise<void>;
}

export function SourcesRail({
  studySetId,
  isDemo,
  sources,
  highlightedSourceTitle,
  completeSourceRequest,
  onSourcesChanged,
}: SourcesRailProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [tab, setTab] = useState<"youtube" | "file" | "text">("youtube");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [textTitle, setTextTitle] = useState("");
  const [textBody, setTextBody] = useState("");
  const [completingSourceId, setCompletingSourceId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [railError, setRailError] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { dialogRef, handleCancel, handleBackdropClick } = useModalDialog(modalOpen, () =>
    setModalOpen(false)
  );

  const openTranscriptCompletion = useCallback((src: SourceItem) => {
    setCompletingSourceId(src.id);
    setTextTitle(src.title);
    setTextBody("");
    setTab("text");
    setError("");
    setModalOpen(true);
  }, []);

  useEffect(() => {
    if (!completeSourceRequest) return;
    const match = sources.find((s) => s.id === completeSourceRequest.id);
    if (match) {
      openTranscriptCompletion(match);
    }
  }, [completeSourceRequest, sources, openTranscriptCompletion]);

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
    setRailError("");
    setDeletingId(sourceId);
    try {
      await deleteSource(studySetId, sourceId);
      setConfirmDeleteId(null);
      await onSourcesChanged();
    } catch (err) {
      setRailError(err instanceof Error ? err.message : "Could not remove source");
    } finally {
      setDeletingId(null);
    }
  };

  const renderIcon = (type: SourceItem["source_type"]) => {
    if (type === "youtube") return <Film className="h-3.5 w-3.5 text-secondary" strokeWidth={1.5} />;
    if (type === "pptx") return <Presentation className="h-3.5 w-3.5 text-secondary" strokeWidth={1.5} />;
    return <FileText className="h-3.5 w-3.5 text-secondary" strokeWidth={1.5} />;
  };

  return (
    <aside className="flex h-full flex-col justify-between bg-surface-container-low lg:border-r lg:border-outline-variant">
      <div className="flex-1 overflow-y-auto p-4">
        <div className="mb-3 flex items-center justify-between border-b border-outline-variant pb-2.5">
          <div className="flex items-center gap-2">
            <h2 className="font-mono text-xs font-medium uppercase tracking-wider text-on-surface-variant">
              Sources
            </h2>
            <span className="rounded-[4px] border border-outline-variant bg-surface-container px-1.5 py-0.5 font-mono text-[11px] text-on-surface">
              {sources.length}
            </span>
          </div>
          {isDemo && (
            <span className="rounded-[4px] border border-secondary/35 bg-secondary-container px-2 py-0.5 font-mono text-[10px] font-medium uppercase text-secondary">
              Sample
            </span>
          )}
        </div>

        <div className="space-y-2.5">
          {railError && (
            <p className="flex items-start gap-2 rounded-[6px] border border-error/40 bg-error-container p-2.5 text-xs text-error">
              <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
              <span>{railError}</span>
            </p>
          )}
          {sources.map((src, idx) => {
            const isHighlighted =
              highlightedSourceTitle &&
              src.title.toLowerCase().includes(highlightedSourceTitle.toLowerCase().slice(0, 16));
            const isConfirmingDelete = confirmDeleteId === src.id;
            const isDeleting = deletingId === src.id;
            return (
              <div
                key={src.id}
                className={cn(
                  "group rounded-[8px] border p-3 transition-colors",
                  isHighlighted
                    ? "border-secondary bg-secondary-container"
                    : "border-outline-variant bg-surface-container hover:bg-surface-container-high"
                )}
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 rounded-[4px] border border-secondary/30 bg-secondary-container px-1.5 py-0.5">
                    {renderIcon(src.source_type)}
                    <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-secondary">
                      {src.source_type}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {src.status === "ready" ? (
                      <span className="inline-flex items-center gap-1 rounded-[4px] border border-tertiary/35 bg-tertiary-container px-1.5 py-0.5 font-mono text-[10px] text-tertiary">
                        <CheckCircle2 className="h-3 w-3 shrink-0" strokeWidth={1.5} />
                        Ready
                      </span>
                    ) : src.status === "failed" ? (
                      <span className="inline-flex items-center gap-1 rounded-[4px] border border-error/35 bg-error-container px-1.5 py-0.5 font-mono text-[10px] text-error">
                        <XCircle className="h-3 w-3 shrink-0" strokeWidth={1.5} />
                        Failed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-[4px] border border-warning/35 bg-warning-container px-1.5 py-0.5 font-mono text-[10px] text-warning">
                        <AlertTriangle className="h-3 w-3 shrink-0" strokeWidth={1.5} />
                        {src.status === "needs_transcript" ? "Transcript Needed" : src.status}
                      </span>
                    )}
                    {!isDemo && (
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() =>
                          setConfirmDeleteId((prev) => (prev === src.id ? null : src.id))
                        }
                        aria-label={`Remove ${src.title}`}
                        title="Remove source"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-outline-variant bg-surface-container-lowest text-on-surface-variant transition-colors hover:border-error/40 hover:bg-error-container hover:text-error disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </button>
                    )}
                  </div>
                </div>

                <p
                  title={src.title}
                  className="line-clamp-2 text-sm font-medium leading-snug text-on-surface"
                >
                  {src.title.split("_").map((part, partIdx, arr) => (
                    <span key={partIdx}>
                      {part}
                      {partIdx < arr.length - 1 && (
                        <>
                          _<wbr />
                        </>
                      )}
                    </span>
                  ))}
                </p>

                <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-on-surface-variant">
                  <span>Source #{idx + 1}</span>
                  <span>~{src.token_estimate.toLocaleString()} tokens</span>
                </div>

                {(src.status === "needs_transcript" || src.status === "failed") && src.error_message && (
                  <p className="mt-2 rounded-[6px] border border-outline-variant bg-surface-container-low p-2 text-[11px] leading-relaxed text-on-surface-variant">
                    {src.error_message}
                  </p>
                )}

                {src.status === "needs_transcript" && (
                  <button
                    type="button"
                    onClick={() => openTranscriptCompletion(src)}
                    className="mt-2.5 w-full rounded-[6px] border border-warning/40 bg-warning-container py-1.5 text-xs font-medium text-warning transition hover:opacity-90"
                  >
                    Paste Transcript / .SRT
                  </button>
                )}

                {isConfirmingDelete && !isDemo && (
                  <div className="mt-2.5 flex items-center justify-between gap-2 rounded-[6px] border border-error/35 bg-error-container px-2.5 py-2">
                    <span className="text-xs font-medium text-error">Remove source?</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-7 rounded-[6px] border border-outline-variant bg-surface-container px-2.5 py-1 text-xs font-medium text-on-surface transition hover:bg-surface-container-high disabled:opacity-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => handleDelete(src.id)}
                        className="inline-flex min-h-7 items-center gap-1 rounded-[6px] border border-error bg-surface-container-lowest px-2.5 py-1 text-xs font-medium text-error transition hover:bg-error-container disabled:opacity-60"
                      >
                        {isDeleting && <Loader2 className="h-3 w-3 animate-spin" strokeWidth={1.5} />}
                        <span>{isDeleting ? "Removing…" : "Confirm"}</span>
                      </button>
                    </div>
                  </div>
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
          className="flex min-h-10 w-full items-center justify-center gap-2 rounded-[6px] border border-outline-variant bg-surface-container px-4 py-2 text-xs font-medium text-on-surface transition hover:bg-surface-container-high disabled:cursor-not-allowed disabled:bg-surface-container-highest disabled:text-on-surface-variant"
        >
          <Plus className="h-4 w-4 text-primary" strokeWidth={1.5} />
          <span>{isDemo ? "Sample Sources Locked" : "Add Study Source"}</span>
        </button>
      </div>

      {modalOpen && (
        <dialog
          ref={dialogRef}
          onCancel={handleCancel}
          onClick={handleBackdropClick}
          aria-label="Add study source"
          className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-[8px] border border-outline-variant bg-surface-container p-0 text-on-surface"
        >
          <div className="p-6">
            <div className="mb-4 flex items-center justify-between border-b border-outline-variant pb-3">
              <h3 className="font-serif text-xl font-semibold text-on-surface">
                {completingSourceId ? "Complete YouTube Transcript" : "Add Study Material"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            {!completingSourceId && (
              <div className="mb-4 grid grid-cols-3 gap-1.5">
                {(["youtube", "file", "text"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setTab(t);
                      setError("");
                    }}
                    className={cn(
                      "rounded-[6px] border py-2 text-xs font-medium transition",
                      tab === t
                        ? "border-primary bg-primary-container text-on-primary"
                        : "border-outline-variant bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                    )}
                  >
                    {t === "youtube" ? "YouTube URL" : t === "file" ? "Upload File" : "Paste Notes"}
                  </button>
                ))}
              </div>
            )}

            {error && (
              <p className="mb-3 flex items-start gap-2 rounded-[6px] border border-error/40 bg-error-container p-3 text-xs text-error">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
                <span>{error}</span>
              </p>
            )}

            {tab === "youtube" && (
              <form onSubmit={handleYouTubeSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="source-youtube-url"
                    className="mb-1.5 block text-xs font-medium text-on-surface-variant"
                  >
                    YouTube lecture link
                  </label>
                  <input
                    id="source-youtube-url"
                    type="url"
                    required
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full rounded-[6px] border border-outline-variant bg-surface-container-lowest px-3 py-2.5 font-mono text-xs text-on-surface placeholder:text-on-surface-variant"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="flex min-h-10 w-full items-center justify-center gap-2 rounded-[6px] border border-primary bg-primary-container py-2 text-sm font-medium text-on-primary transition hover:opacity-90 disabled:opacity-60"
                >
                  {busy && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}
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
                  className="flex w-full flex-col items-center justify-center rounded-[6px] border border-dashed border-outline-variant bg-surface-container-lowest px-6 py-9 text-center transition hover:bg-surface-container-high"
                >
                  {busy ? (
                    <Loader2 className="mb-2 h-6 w-6 animate-spin text-secondary" strokeWidth={1.5} />
                  ) : (
                    <Upload className="mb-2 h-6 w-6 text-secondary" strokeWidth={1.5} />
                  )}
                  <span className="text-sm font-medium text-on-surface">
                    {busy ? "Parsing & Indexing Chunks…" : "Select PDF, PPTX, DOCX, TXT, or SRT/VTT"}
                  </span>
                  <span className="mt-1 font-mono text-xs text-on-surface-variant">
                    Max 15 MB · Auto OCR fallback for scanned PDFs
                  </span>
                </button>
              </div>
            )}

            {tab === "text" && (
              <form onSubmit={handleTextSubmit} className="space-y-3">
                {completingSourceId && (
                  <p className="flex items-start gap-2 rounded-[6px] border border-warning/35 bg-warning-container p-2.5 text-xs text-warning">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
                    <span>
                      YouTube blocked automated fetching from the cloud worker. Paste the video transcript below to finish indexing.
                    </span>
                  </p>
                )}
                <input
                  type="text"
                  aria-label="Source title"
                  value={textTitle}
                  onChange={(e) => setTextTitle(e.target.value)}
                  placeholder="Source Title (e.g., Week 4 Lecture Transcript)"
                  className="w-full rounded-[6px] border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant"
                />
                <textarea
                  rows={6}
                  required
                  aria-label="Study material transcript or notes"
                  value={textBody}
                  onChange={(e) => setTextBody(e.target.value)}
                  placeholder="Paste lecture transcript, textbook chapter, or notes here..."
                  className="w-full rounded-[6px] border border-outline-variant bg-surface-container-lowest p-3 text-sm leading-relaxed text-on-surface placeholder:text-on-surface-variant"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="flex min-h-10 w-full items-center justify-center gap-2 rounded-[6px] border border-primary bg-primary-container py-2 text-sm font-medium text-on-primary transition hover:opacity-90 disabled:opacity-60"
                >
                  {busy && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}
                  <span>{busy ? "Indexing Text…" : "Save & Index Study Material"}</span>
                </button>
              </form>
            )}
          </div>
        </dialog>
      )}
    </aside>
  );
}
