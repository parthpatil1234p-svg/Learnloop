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
} from "lucide-react";
import { ingestFileSource, ingestTextSource, ingestYouTubeSource, deleteSource } from "@/lib/api";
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
    if (type === "youtube") return <Film className="h-4 w-4 text-cyan-500" />;
    if (type === "pptx") return <Presentation className="h-4 w-4 text-indigo-400" />;
    return <FileText className="h-4 w-4 text-emerald-400" />;
  };

  return (
    <aside className="flex h-full flex-col justify-between border-r border-slate-200 bg-white dark:border-slate-800/70 dark:bg-[#121826]">
      <div className="flex-1 overflow-y-auto p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Sources
            </h2>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {sources.length}
            </span>
          </div>
          {isDemo && (
            <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 font-mono text-[10px] text-indigo-500 dark:text-indigo-300">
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
                    ? "border-cyan-400 bg-cyan-500/10 ring-2 ring-cyan-400/50"
                    : "border-slate-200 bg-slate-50/80 hover:border-indigo-400/50 dark:border-slate-800 dark:bg-[#181f2e]"
                )}
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {renderIcon(src.source_type)}
                    <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {src.source_type}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {src.status === "ready" ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-600 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        Ready
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-600 dark:text-amber-300">
                        <AlertTriangle className="h-3 w-3" />
                        {src.status === "needs_transcript" ? "Transcript Needed" : src.status}
                      </span>
                    )}
                    {!isDemo && (
                      <button
                        type="button"
                        onClick={() => handleDelete(src.id)}
                        aria-label={`Remove ${src.title}`}
                        className="rounded p-0.5 text-slate-400 opacity-0 transition hover:text-rose-500 group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="line-clamp-2 text-xs font-semibold leading-snug text-slate-900 dark:text-slate-100">
                  {src.title}
                </p>

                <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Source #{idx + 1}</span>
                  <span>~{src.token_estimate.toLocaleString()} tokens</span>
                </div>

                {src.status === "needs_transcript" && (
                  <button
                    type="button"
                    onClick={() => openTranscriptCompletion(src)}
                    className="mt-2.5 w-full rounded-lg border border-amber-500/40 bg-amber-500/15 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-500/25 dark:text-amber-200"
                  >
                    Paste Transcript / .SRT
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="border-t border-slate-200 p-4 dark:border-slate-800/70">
        <button
          type="button"
          disabled={isDemo}
          onClick={() => {
            setCompletingSourceId(null);
            setError("");
            setModalOpen(true);
          }}
          title={isDemo ? "Demo set is read-only — create a new Study Set from Home to upload your own" : "Add YouTube, PDF, PPTX, DOCX, or text"}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-100 px-4 py-2.5 text-xs font-semibold text-slate-900 transition hover:border-indigo-500 hover:bg-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-[#1e2638] dark:text-white"
        >
          <Plus className="h-4 w-4 text-indigo-500" />
          <span>{isDemo ? "Demo Sources Locked" : "Add Study Source"}</span>
        </button>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Add study source"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#121826]">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {completingSourceId ? "Complete YouTube Transcript" : "Add Educational Source"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!completingSourceId && (
              <div className="mb-4 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#0a0e17]">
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
                        ? "bg-white text-slate-900 shadow-sm dark:bg-[#1e2638] dark:text-white"
                        : "text-slate-500 hover:text-slate-900 dark:text-slate-400"
                    )}
                  >
                    {t === "youtube" ? "YouTube URL" : t === "file" ? "Upload File" : "Paste Notes"}
                  </button>
                ))}
              </div>
            )}

            {error && (
              <p className="mb-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-300">
                {error}
              </p>
            )}

            {tab === "youtube" && (
              <form onSubmit={handleYouTubeSubmit} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    YouTube Lecture Link
                  </label>
                  <input
                    type="url"
                    required
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#181f2e] dark:text-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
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
                  className="flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center transition hover:border-indigo-500 dark:border-slate-700 dark:bg-[#181f2e]"
                >
                  {busy ? (
                    <Loader2 className="mb-2 h-7 w-7 animate-spin text-indigo-500" />
                  ) : (
                    <Upload className="mb-2 h-7 w-7 text-indigo-500" />
                  )}
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {busy ? "Parsing & Indexing Chunks…" : "Select PDF, PPTX, DOCX, TXT, or SRT/VTT"}
                  </span>
                  <span className="mt-1 font-mono text-xs text-slate-500">
                    Max 15 MB · Auto Gemini OCR fallback for scanned PDFs
                  </span>
                </button>
              </div>
            )}

            {tab === "text" && (
              <form onSubmit={handleTextSubmit} className="space-y-3">
                {completingSourceId && (
                  <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-700 dark:text-amber-300">
                    YouTube blocked automated fetching from the cloud worker. Paste the video transcript below to finish indexing!
                  </p>
                )}
                <input
                  type="text"
                  value={textTitle}
                  onChange={(e) => setTextTitle(e.target.value)}
                  placeholder="Source Title (e.g., Week 4 Lecture Transcript)"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#181f2e] dark:text-white"
                />
                <textarea
                  rows={6}
                  required
                  value={textBody}
                  onChange={(e) => setTextBody(e.target.value)}
                  placeholder="Paste lecture transcript, textbook chapter, or notes here..."
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#181f2e] dark:text-white"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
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
