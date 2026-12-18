"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  FileText,
  Film,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Presentation,
  Trash2,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { UnderlineTabs } from "@/components/ui/underline-tabs";
import { useModalDialog } from "@/hooks/useDialogDismiss";
import { deleteSource, ingestFileSource, ingestTextSource, ingestYouTubeSource } from "@/lib/api";
import type { SourceItem } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SourcesRailProps {
  studySetId: string;
  isDemo: boolean;
  sources: SourceItem[];
  highlightedSourceTitle?: string | null;
  highlightNonce?: number;
  completeSourceRequest?: { id: string; nonce: number } | null;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onSourcesChanged: () => Promise<void>;
}

const SOURCE_TABS = [
  { id: "youtube" as const, label: "Paste Link" },
  { id: "file" as const, label: "Upload File" },
  { id: "text" as const, label: "Paste Notes" },
];

export function SourcesRail({
  studySetId,
  isDemo,
  sources,
  highlightedSourceTitle,
  highlightNonce = 0,
  completeSourceRequest,
  collapsed = false,
  onToggleCollapse,
  onSourcesChanged,
}: SourcesRailProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [tab, setTab] = useState<"youtube" | "file" | "text">("youtube");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [textTitle, setTextTitle] = useState("");
  const [textBody, setTextBody] = useState("");
  const [completingSourceId, setCompletingSourceId] = useState<string | null>(null);
  const [selectedSourceId, setSelectedSourceId] = useState<string | null>(null);
  const [pendingDeleteSource, setPendingDeleteSource] = useState<SourceItem | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [railError, setRailError] = useState("");
  const [busy, setBusy] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [railDragOver, setRailDragOver] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const { dialogRef, handleCancel, handleBackdropClick } = useModalDialog(modalOpen, () =>
    setModalOpen(false)
  );
  const {
    dialogRef: deleteDialogRef,
    handleCancel: handleDeleteCancel,
    handleBackdropClick: handleDeleteBackdrop,
  } = useModalDialog(Boolean(pendingDeleteSource), () => {
    if (!deletingId) setPendingDeleteSource(null);
  });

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

  useEffect(() => {
    if (!highlightedSourceTitle) return;
    const match = sources.find((s) =>
      s.title.toLowerCase().includes(highlightedSourceTitle.toLowerCase().slice(0, 16))
    );
    if (match) {
      setSelectedSourceId(match.id);
      rowRefs.current[match.id]?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [highlightedSourceTitle, highlightNonce, sources]);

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
    setRailError("");
    try {
      await ingestFileSource(studySetId, file);
      await onSourcesChanged();
      setModalOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to process document";
      setError(msg);
      if (!modalOpen) {
        setRailError(msg);
      }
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

  const handleConfirmDelete = async () => {
    if (isDemo || !pendingDeleteSource) return;
    const targetId = pendingDeleteSource.id;
    setRailError("");
    setDeletingId(targetId);
    try {
      await deleteSource(studySetId, targetId);
      setPendingDeleteSource(null);
      await onSourcesChanged();
    } catch (err) {
      setRailError(err instanceof Error ? err.message : "Could not remove source");
    } finally {
      setDeletingId(null);
    }
  };

  const renderIcon = (type: SourceItem["source_type"]) => {
    if (type === "youtube") return <Film className="h-4 w-4 shrink-0 text-ink-2" strokeWidth={1.5} />;
    if (type === "pptx")
      return <Presentation className="h-4 w-4 shrink-0 text-ink-2" strokeWidth={1.5} />;
    return <FileText className="h-4 w-4 shrink-0 text-ink-2" strokeWidth={1.5} />;
  };

  const inputBase =
    "h-10 w-full rounded-[8px] border border-line bg-card px-3 text-[15px] text-ink placeholder:text-ink-muted transition-colors hover:border-line-hover focus:border-[var(--ll-focus)] focus:outline-none focus-visible:outline-none focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ll-focus)_18%,transparent)]";

  if (collapsed) {
    return (
      <aside
        data-surface=""
        className="flex h-full w-14 flex-col items-center justify-between border-r border-line bg-rail py-3"
      >
        <div className="flex flex-col items-center gap-2">
          {onToggleCollapse && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onToggleCollapse}
              aria-label="Expand sources rail"
              title="Expand sources"
            >
              <PanelLeftOpen className="h-4 w-4" strokeWidth={1.5} />
            </Button>
          )}
          <span className="font-mono text-[11px] font-medium tabular-nums text-ink-muted">
            {sources.length}
          </span>
          <div className="mt-1 flex flex-col items-center gap-1">
            {sources.map((src) => (
              <button
                key={src.id}
                type="button"
                title={src.title}
                onClick={() => {
                  setSelectedSourceId(src.id);
                  onToggleCollapse?.();
                }}
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-[6px] transition-colors hover:bg-sunken",
                  selectedSourceId === src.id && "border border-line bg-card"
                )}
              >
                {renderIcon(src.source_type)}
              </button>
            ))}
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={isDemo}
          onClick={() => {
            setCompletingSourceId(null);
            setError("");
            setModalOpen(true);
          }}
          aria-label="Add study source"
          title={isDemo ? "Sample sources are read-only" : "Add study source"}
        >
          <Plus className="h-4 w-4" strokeWidth={1.5} />
        </Button>
      </aside>
    );
  }

  return (
    <aside
      data-surface=""
      onDragOver={(e) => {
        if (isDemo) return;
        e.preventDefault();
        setRailDragOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
        setRailDragOver(false);
      }}
      onDrop={(e) => {
        if (isDemo) return;
        e.preventDefault();
        setRailDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) {
          void handleFileUpload(file);
        }
      }}
      className="relative flex h-full flex-col justify-between bg-rail lg:border-r lg:border-line"
    >
      {railDragOver && !isDemo && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2 z-20 flex items-center justify-center rounded-[8px] border border-dashed border-primary bg-[var(--ll-overlay)] px-4 text-center"
        >
          <span className="font-sans text-[13px] font-medium text-ink">
            Drop file to add source
          </span>
        </div>
      )}
      <div className="flex-1 overflow-y-auto overscroll-contain">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-medium text-ink">
              Sources
            </h2>
            <span className="font-mono text-xs tabular-nums text-ink-muted">
              ({sources.length})
            </span>
          </div>
          {onToggleCollapse && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onToggleCollapse}
              aria-label="Collapse sources rail"
              title="Collapse sources"
              className="hidden xl:inline-flex"
            >
              <PanelLeftClose className="h-4 w-4" strokeWidth={1.5} />
            </Button>
          )}
        </div>

        {railError && (
          <div className="mx-3 mt-3 flex items-start gap-2 rounded-[8px] border border-[var(--ll-error-border)] bg-[var(--ll-error-bg)] p-2.5 text-[13px] text-error">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span>{railError}</span>
          </div>
        )}

        <div className="divide-y divide-line">
          {sources.map((src, idx) => {
            const isHighlighted =
              Boolean(highlightedSourceTitle) &&
              src.title.toLowerCase().includes(highlightedSourceTitle!.toLowerCase().slice(0, 16));
            const isActive = selectedSourceId === src.id || isHighlighted;

            return (
              <div
                key={`${src.id}-${isHighlighted ? highlightNonce : 0}`}
                ref={(el) => {
                  rowRefs.current[src.id] = el;
                }}
                className={cn(
                  "group relative min-h-[56px] px-4 py-3 transition-colors duration-[120ms]",
                  isActive
                    ? "border-l-2 border-l-primary bg-[var(--ll-primary-soft)] pl-[14px]"
                    : "hover:bg-sunken",
                  isHighlighted && "ll-source-flash"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedSourceId(src.id)}
                    className="flex min-w-0 flex-1 items-start gap-2.5 rounded-[4px] text-left focus-visible:outline-2"
                  >
                    <span className="mt-0.5">{renderIcon(src.source_type)}</span>
                    <span className="min-w-0 flex-1">
                      <span
                        title={src.title}
                        className="line-clamp-2 [overflow-wrap:anywhere] text-[13px] font-medium leading-snug text-ink"
                      >
                        {src.title}
                      </span>
                      <span className="mt-1 block text-xs text-ink-muted tabular-nums">
                        {src.source_type === "youtube"
                          ? "Video lecture"
                          : src.source_type === "pptx"
                            ? "Slide deck"
                            : src.source_type === "pdf"
                              ? "PDF document"
                              : src.source_type === "docx"
                                ? "Word document"
                                : "Text note"}{" "}
                        · #{idx + 1}
                      </span>
                    </span>
                  </button>

                  {!isDemo && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={deletingId === src.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setPendingDeleteSource(src);
                      }}
                      aria-label={`Remove ${src.title}`}
                      title="Remove source"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                    </Button>
                  )}
                </div>

                {(src.status === "needs_transcript" || src.status === "failed") && (
                  <div className="mt-2.5 rounded-[8px] border border-[var(--ll-warning-border)] bg-[var(--ll-warning-bg)] p-2.5 text-[12px] text-warning">
                    <p className="flex items-start gap-1.5 leading-snug">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                      <span>
                        {src.error_message ||
                          (src.status === "needs_transcript"
                            ? "Transcript required to index this lecture."
                            : "Failed to index source.")}
                      </span>
                    </p>
                    {src.status === "needs_transcript" && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          openTranscriptCompletion(src);
                        }}
                        className="mt-2 w-full"
                      >
                        Paste transcript / .SRT
                      </Button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="border-t border-line p-3 pb-16 lg:pb-3">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={isDemo}
          onClick={() => {
            setCompletingSourceId(null);
            setError("");
            setModalOpen(true);
          }}
          title={
            isDemo
              ? "Sample notebook is read-only — create a new notebook from Home to add sources"
              : "Add YouTube, PDF, PPTX, DOCX, or text"
          }
          className="w-full"
        >
          <Plus className="h-4 w-4" strokeWidth={1.5} />
          <span>{isDemo ? "Read-only sample" : "Add source"}</span>
        </Button>
      </div>

      {/* Add Source Modal */}
      {modalOpen && (
        <dialog
          ref={dialogRef}
          onCancel={handleCancel}
          onClick={handleBackdropClick}
          aria-label="Add study source"
          className="m-0 mt-auto max-h-[90vh] w-full max-w-none overflow-y-auto rounded-t-[16px] border border-line bg-popover p-0 text-ink shadow-paper-3 sm:m-auto sm:w-[calc(100%-2rem)] sm:max-w-[520px] sm:rounded-[16px]"
        >
          <div className="p-6">
            <div
              aria-hidden="true"
              className="mx-auto mb-3 h-1 w-9 rounded-full bg-line-strong sm:hidden"
            />

            <div className="mb-4 flex items-start justify-between gap-3 border-b border-line pb-4">
              <div>
                <h3 className="font-display text-[22px] font-medium text-ink">
                  {completingSourceId ? "Complete lecture transcript" : "Add study source"}
                </h3>
                <p className="mt-0.5 text-sm text-ink-muted">
                  Attach readings or lectures to ground notes, cards, and tutor replies.
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            </div>

            {!completingSourceId && (
              <UnderlineTabs
                items={SOURCE_TABS}
                value={tab}
                onChange={(t) => {
                  setTab(t);
                  setError("");
                }}
                layoutId="sources-modal-tab"
                ariaLabel="Source format"
                className="mb-5"
              />
            )}

            {error && (
              <p className="mb-4 flex items-start gap-2 rounded-[8px] border border-[var(--ll-error-border)] bg-[var(--ll-error-bg)] p-3 text-[13px] text-error">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
                <span>{error}</span>
              </p>
            )}

            {tab === "youtube" && (
              <form onSubmit={handleYouTubeSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="source-youtube-url"
                    className="mb-2 block text-[13px] font-medium text-ink-2"
                  >
                    YouTube lecture link
                  </label>
                  <input
                    id="source-youtube-url"
                    type="url"
                    required
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="https://youtube.com/watch?v=..."
                    className={cn(inputBase, "font-mono text-sm")}
                  />
                </div>
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={busy}
                  loadingLabel="Indexing…"
                  className="w-full"
                >
                  Add YouTube lecture
                </Button>
              </form>
            )}

            {tab === "file" && (
              <div className="space-y-3">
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
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const f = e.dataTransfer.files?.[0];
                    if (f) handleFileUpload(f);
                  }}
                  className={cn(
                    "flex w-full flex-col items-center justify-center rounded-[12px] border px-6 py-10 text-center transition-colors",
                    isDragging
                      ? "border-solid border-[var(--ll-focus)] bg-card"
                      : "border-dashed border-line-strong bg-sunken hover:border-line-hover"
                  )}
                >
                  <Upload className="mb-2 h-5 w-5 text-ink-2" strokeWidth={1.5} />
                  <span className="text-sm font-medium text-ink">
                    {busy
                      ? "Parsing & indexing chunks…"
                      : isDragging
                        ? "Release to add"
                        : "Select or drop document"}
                  </span>
                  <span className="mt-1 font-mono text-[11px] text-ink-muted">
                    PDF · PPTX · DOCX · TXT · MD · SRT · VTT
                  </span>
                </button>
              </div>
            )}

            {tab === "text" && (
              <form onSubmit={handleTextSubmit} className="space-y-4">
                {completingSourceId && (
                  <p className="flex items-start gap-2 rounded-[8px] border border-[var(--ll-warning-border)] bg-[var(--ll-warning-bg)] p-3 text-[13px] text-warning">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
                    <span>
                      Automated captions were unavailable. Paste the transcript below to finish indexing.
                    </span>
                  </p>
                )}
                <div>
                  <label
                    htmlFor="source-text-title"
                    className="mb-2 block text-[13px] font-medium text-ink-2"
                  >
                    Source title
                  </label>
                  <input
                    id="source-text-title"
                    type="text"
                    aria-label="Source title"
                    value={textTitle}
                    onChange={(e) => setTextTitle(e.target.value)}
                    placeholder="Week 4 Lecture Transcript"
                    className={inputBase}
                  />
                </div>
                <div>
                  <label
                    htmlFor="source-text-body"
                    className="mb-2 block text-[13px] font-medium text-ink-2"
                  >
                    Study material transcript or notes
                  </label>
                  <textarea
                    id="source-text-body"
                    rows={6}
                    required
                    aria-label="Study material transcript or notes"
                    value={textBody}
                    onChange={(e) => setTextBody(e.target.value)}
                    placeholder="Paste lecture transcript, chapter excerpt, or notes..."
                    className="min-h-[120px] w-full rounded-[8px] border border-line bg-card p-3 text-[15px] leading-relaxed text-ink placeholder:text-ink-muted transition-colors hover:border-line-hover focus:border-[var(--ll-focus)] focus:outline-none"
                  />
                </div>
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={busy}
                  loadingLabel="Indexing…"
                  className="w-full"
                >
                  Save & index material
                </Button>
              </form>
            )}
          </div>
        </dialog>
      )}

      {/* Delete Source Confirmation Dialog */}
      {pendingDeleteSource && (
        <dialog
          ref={deleteDialogRef}
          onCancel={handleDeleteCancel}
          onClick={handleDeleteBackdrop}
          aria-labelledby="delete-source-title"
          className="m-0 mt-auto max-h-[90vh] w-full max-w-none rounded-t-[16px] border border-line bg-popover p-0 text-ink shadow-paper-3 sm:m-auto sm:w-[calc(100%-2rem)] sm:max-w-[440px] sm:rounded-[16px]"
        >
          <div className="p-6">
            <div
              aria-hidden="true"
              className="mx-auto mb-3 h-1 w-9 rounded-full bg-line-strong sm:hidden"
            />
            <h3 id="delete-source-title" className="font-display text-[22px] font-medium text-ink">
              Remove source?
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
              “{pendingDeleteSource.title}” and its indexed passages will be removed from this notebook.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2 border-t border-line pt-4">
              <Button
                type="button"
                variant="secondary"
                size="md"
                disabled={Boolean(deletingId)}
                onClick={() => setPendingDeleteSource(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="md"
                loading={Boolean(deletingId)}
                loadingLabel="Removing…"
                onClick={handleConfirmDelete}
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                <span>Remove source</span>
              </Button>
            </div>
          </div>
        </dialog>
      )}
    </aside>
  );
}
