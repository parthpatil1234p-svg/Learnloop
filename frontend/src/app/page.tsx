"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  FileText,
  MoreHorizontal,
  Moon,
  Search,
  Settings,
  Sun,
  Trash2,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useTheme } from "@/components/ThemeProvider";
import { Button } from "@/components/ui/button";
import { CitationChip } from "@/components/ui/citation-chip";
import { PaperCard } from "@/components/ui/paper-card";
import { UnderlineTabs } from "@/components/ui/underline-tabs";
import { AuthAccountButton } from "@/components/workspace/AuthAccountButton";
import { AuthModal } from "@/components/workspace/AuthModal";
import { BackendStatusPill } from "@/components/workspace/BackendStatusPill";
import { SettingsModal } from "@/components/workspace/SettingsModal";
import { useModalDialog } from "@/hooks/useDialogDismiss";
import {
  createStudySet,
  deleteStudySet,
  ingestFileSource,
  ingestTextSource,
  ingestYouTubeSource,
  listStudySets,
} from "@/lib/api";
import { DEMO_STUDY_SET_ID } from "@/lib/demoFallback";
import type { CitationRef, StudySetSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

type IntakeMode = "youtube" | "upload" | "paste";
type LibrarySort = "recent" | "title" | "sources";

const INTAKE_TABS: readonly { id: IntakeMode; label: string }[] = [
  { id: "youtube", label: "Paste Link" },
  { id: "upload", label: "Upload File" },
  { id: "paste", label: "Paste Notes" },
];

const SPECIMEN_CITATIONS: Record<number, { ref: CitationRef; excerpt: string }> = {
  1: {
    ref: {
      ref: 1,
      source_title: "CS224N: Attention & Transformers",
      locator: "12:41",
      source_type: "youtube",
    },
    excerpt:
      "As key dimension d_k grows, raw dot products grow large in variance, pushing softmax into regions with tiny gradients.",
  },
  2: {
    ref: {
      ref: 2,
      source_title: "Lecture_08_Transformer_Slides.pptx",
      locator: "Slide 4",
      source_type: "pptx",
    },
    excerpt:
      "Scaling by 1 / sqrt(d_k) restores unit variance prior to softmax so backpropagation remains well-conditioned.",
  },
};

const ACCEPTED_TYPES_CAPTION = "PDF · PPTX · DOCX · TXT · MD · SRT · VTT";

function formatRelativeDate(iso?: string | null): string {
  if (!iso) return "Sample";
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "Saved";
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export default function HomePage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const prefersReducedMotion = useReducedMotion();

  const [inputMode, setInputMode] = useState<IntakeMode>("youtube");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [pasteTitle, setPasteTitle] = useState("");
  const [pasteText, setPasteText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [studySets, setStudySets] = useState<StudySetSummary[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(true);
  const [libraryError, setLibraryError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<LibrarySort>("recent");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [pendingDeleteSet, setPendingDeleteSet] = useState<StudySetSummary | null>(null);
  const [deletingSetId, setDeletingSetId] = useState<string | null>(null);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    dialogRef: deleteDialogRef,
    handleCancel: handleDeleteCancel,
    handleBackdropClick: handleDeleteBackdrop,
  } = useModalDialog(Boolean(pendingDeleteSet), () => {
    if (!deletingSetId) setPendingDeleteSet(null);
  });

  const loadWorkspaceData = useCallback(async () => {
    setLibraryLoading(true);
    setLibraryError("");
    try {
      const { sets } = await listStudySets();
      setStudySets(sets);
    } catch (err) {
      setLibraryError(err instanceof Error ? err.message : "Could not load your study notebooks");
    } finally {
      setLibraryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  useEffect(() => {
    if (!openMenuId) return;
    const closeMenu = () => setOpenMenuId(null);
    window.addEventListener("click", closeMenu);
    return () => window.removeEventListener("click", closeMenu);
  }, [openMenuId]);

  const handleConfirmDeleteNotebook = async () => {
    if (!pendingDeleteSet) return;
    const targetId = pendingDeleteSet.id;
    setLibraryError("");
    setDeletingSetId(targetId);
    try {
      await deleteStudySet(targetId);
      setStudySets((prev) => prev.filter((item) => item.id !== targetId));
      setPendingDeleteSet(null);
    } catch (err) {
      setLibraryError(err instanceof Error ? err.message : "Could not delete study notebook");
    } finally {
      setDeletingSetId(null);
    }
  };

  const handleLaunchStudySet = async () => {
    setError("");
    setBusy(true);
    try {
      let title = "Untitled Study Set";
      if (inputMode === "youtube") {
        if (!youtubeUrl.trim()) throw new Error("Enter a YouTube lecture link first.");
        title = "YouTube Lecture Study Set";
      } else if (inputMode === "upload") {
        if (!selectedFile) throw new Error("Select a PDF, PPTX, DOCX, or TXT file first.");
        title = selectedFile.name.replace(/\.[^.]+$/, "");
      } else {
        if (pasteText.trim().length < 30) {
          throw new Error("Paste at least 30 characters of study content.");
        }
        title = pasteTitle.trim() || "Pasted Study Notes";
      }

      const createdSet = await createStudySet(title);
      if (inputMode === "youtube") {
        await ingestYouTubeSource(createdSet.id, youtubeUrl.trim());
      } else if (inputMode === "upload" && selectedFile) {
        await ingestFileSource(createdSet.id, selectedFile);
      } else {
        await ingestTextSource(createdSet.id, title, pasteText.trim());
      }

      router.push(`/study/${createdSet.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create study notebook");
      setBusy(false);
    }
  };

  const handleIntakeKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && !busy) {
      e.preventDefault();
      handleLaunchStudySet();
    }
  };

  const handleDropFile = (e: React.DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) {
      setSelectedFile(dropped);
      setError("");
    }
  };

  const guestNotebookCount = useMemo(
    () => studySets.filter((s) => !s.is_demo).length,
    [studySets]
  );

  const filteredSets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = q
      ? studySets.filter(
          (s) =>
            s.title.toLowerCase().includes(q) ||
            (s.description && s.description.toLowerCase().includes(q))
        )
      : studySets;

    return [...matched].sort((a, b) => {
      if (sortBy === "title") return a.title.localeCompare(b.title);
      if (sortBy === "sources") return b.source_count - a.source_count;
      const tA = a.updated_at ? Date.parse(a.updated_at) : 0;
      const tB = b.updated_at ? Date.parse(b.updated_at) : 0;
      return tB - tA;
    });
  }, [studySets, searchQuery, sortBy]);

  const enterProps = (delayIndex: number) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 8 },
          animate: { opacity: 1, y: 0 },
          transition: {
            duration: 0.24,
            delay: delayIndex * 0.06,
            ease: [0.16, 1, 0.3, 1] as const,
          },
        };

  const inputBase =
    "h-10 w-full rounded-[8px] border border-line bg-card px-3 text-[15px] text-ink placeholder:text-ink-muted transition-colors hover:border-line-hover focus:border-[var(--ll-focus)] focus:outline-none focus-visible:outline-none focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ll-focus)_18%,transparent)]";

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      {/* Static Home Top Bar (56px) */}
      <header className="sticky top-0 z-30 h-14 border-b border-line bg-canvas">
        <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" aria-label="Learnloop Home" className="inline-flex items-center">
            <BrandLogo size="md" />
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <BackendStatusPill />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => {
                setOpenMenuId(null);
                setSettingsOpen(true);
              }}
              aria-label="Model & API Key Settings"
              title="Model & API Keys"
            >
              <Settings className="h-4 w-4" strokeWidth={1.5} />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              title={
                theme === "dark" ? "Switch to light notebook mode" : "Switch to warm charcoal mode"
              }
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" strokeWidth={1.5} />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.5} />
              )}
            </Button>
            <AuthAccountButton
              guestLabel="Sign in"
              onSignInClick={() => {
                setOpenMenuId(null);
                setAuthOpen(true);
              }}
              onSignedOut={loadWorkspaceData}
              onAuthUserChange={setUserEmail}
            />
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* EditorialHero (12-col grid: 7 intake / 5 specimen) */}
        <section
          id="workbench"
          className="mx-auto max-w-[1280px] px-4 pb-6 pt-6 sm:px-6 lg:pb-8 lg:pt-8"
        >
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-6">
            {/* Left Column: Headline + Subhead + Intake Blotter */}
            <div className="lg:col-span-7">
              <p className="mb-2 font-mono text-xs font-medium uppercase tracking-[0.06em] text-ink-2">
                THE STUDY WORKBENCH
              </p>
              <motion.h1
                {...enterProps(0)}
                className="font-display text-[2.25rem] font-medium leading-[1.04] tracking-[-0.02em] text-ink [text-wrap:balance] lg:text-[3.5rem]"
              >
                Turn any lecture into a{" "}
                <mark className="ll-mark italic">study notebook</mark>.
              </motion.h1>

              <motion.p
                {...enterProps(1)}
                className="mt-3 max-w-[52ch] text-[15px] leading-[1.55] text-ink-2 [text-wrap:pretty]"
              >
                Paste a link, drop a file, or add your notes. Every answer cites its source.
              </motion.p>

              <motion.div {...enterProps(2)} className="mt-5">
                <PaperCard
                  padding="blotter"
                  shadow={1}
                  className="rounded-[8px]"
                  onKeyDown={handleIntakeKeyDown}
                >
                  <UnderlineTabs
                    items={INTAKE_TABS}
                    value={inputMode}
                    onChange={(mode) => {
                      setInputMode(mode);
                      setError("");
                    }}
                    layoutId="home-intake-tab"
                    ariaLabel="Study source type"
                  />

                  <div className="mt-5">
                    {inputMode === "youtube" && (
                      <div>
                        <label
                          htmlFor="home-youtube-url"
                          className="mb-2 block text-[13px] font-medium text-ink-2"
                        >
                          YouTube lecture URL
                        </label>
                        <input
                          id="home-youtube-url"
                          type="url"
                          value={youtubeUrl}
                          onChange={(e) => setYoutubeUrl(e.target.value)}
                          placeholder="https://youtube.com/watch?v=..."
                          className={cn(inputBase, "font-mono text-sm")}
                        />
                      </div>
                    )}

                    {inputMode === "upload" && (
                      <div>
                        <span className="mb-2 block text-[13px] font-medium text-ink-2">
                          Study document
                        </span>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept=".pdf,.pptx,.docx,.txt,.md,.srt,.vtt"
                          className="hidden"
                          onChange={(e) => {
                            setSelectedFile(e.target.files?.[0] || null);
                            setError("");
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          onDragOver={(e) => {
                            e.preventDefault();
                            setIsDragging(true);
                          }}
                          onDragLeave={() => setIsDragging(false)}
                          onDrop={handleDropFile}
                          className={cn(
                            "flex min-h-[112px] w-full flex-col items-center justify-center rounded-[12px] border px-4 py-5 text-center transition-colors duration-150",
                            isDragging
                              ? "border-solid border-[var(--ll-focus)] bg-card"
                              : "border-dashed border-line-strong bg-sunken hover:border-line-hover"
                          )}
                        >
                          <Upload className="mb-2 h-5 w-5 text-ink-2" strokeWidth={1.5} />
                          <span className="text-sm font-medium text-ink">
                            {isDragging
                              ? "Release to add"
                              : selectedFile
                                ? selectedFile.name
                                : "Drop a file or choose from device"}
                          </span>
                          <span className="mt-1 font-mono text-[11px] text-ink-muted">
                            {selectedFile
                              ? `${Math.max(1, Math.round(selectedFile.size / 1024)).toLocaleString()} KB · Ready to index`
                              : ACCEPTED_TYPES_CAPTION}
                          </span>
                        </button>
                      </div>
                    )}

                    {inputMode === "paste" && (
                      <div className="space-y-3">
                        <div>
                          <label
                            htmlFor="home-paste-title"
                            className="mb-2 block text-[13px] font-medium text-ink-2"
                          >
                            Topic title (optional)
                          </label>
                          <input
                            id="home-paste-title"
                            type="text"
                            value={pasteTitle}
                            onChange={(e) => setPasteTitle(e.target.value)}
                            placeholder="Week 04 — Attention Mechanisms"
                            className={inputBase}
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="home-paste-body"
                            className="mb-2 block text-[13px] font-medium text-ink-2"
                          >
                            Lecture transcript or notes
                          </label>
                          <textarea
                            id="home-paste-body"
                            rows={4}
                            value={pasteText}
                            onChange={(e) => setPasteText(e.target.value)}
                            placeholder="Paste transcripts, excerpts, or raw class notes..."
                            className="min-h-[96px] w-full rounded-[8px] border border-line bg-card p-3 text-[15px] leading-relaxed text-ink placeholder:text-ink-muted transition-colors hover:border-line-hover focus:border-[var(--ll-focus)] focus:outline-none focus-visible:outline-none focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ll-focus)_18%,transparent)]"
                          />
                        </div>
                      </div>
                    )}

                    {error && (
                      <p className="mt-3 flex items-start gap-2 text-[13px] text-error">
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
                        <span>{error}</span>
                      </p>
                    )}

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                      <span className="font-mono text-[11px] text-ink-muted">
                        {inputMode === "youtube"
                          ? "Captions & transcripts · No login required"
                          : ACCEPTED_TYPES_CAPTION}
                      </span>

                      <Button
                        type="button"
                        variant="primary"
                        size="lg"
                        loading={busy}
                        loadingLabel="Generating…"
                        onClick={handleLaunchStudySet}
                      >
                        <span>Generate notebook</span>
                        <kbd className="hidden font-mono text-[11px] font-normal opacity-70 lg:inline">
                          ⌘↵
                        </kbd>
                      </Button>
                    </div>
                  </div>
                </PaperCard>
              </motion.div>
            </div>

            {/* Right Column: 5-col Specimen with Paper Stack */}
            <motion.div
              {...enterProps(3)}
              className="relative lg:col-span-5 lg:mt-4"
            >
              <div className="relative max-h-[380px] overflow-hidden pb-4 lg:max-h-none lg:overflow-visible lg:pb-0">
                {/* Faint 2-layer offset paper stack */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 translate-x-2 translate-y-2 rounded-[12px] border border-line bg-rail sm:translate-x-3 sm:translate-y-3"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 translate-x-1 translate-y-1 rounded-[12px] border border-line bg-rail sm:translate-x-1.5 sm:translate-y-1.5"
                />

                <PaperCard interactive padding="default" shadow={1}>
                  <p className="font-mono text-xs text-ink-muted">
                    Lecture 04 · Sample excerpt
                  </p>
                  <h2 className="mt-1 font-display text-[20px] font-medium leading-[1.25] text-ink">
                    Scaled Dot-Product Attention
                  </h2>
                  <p className="mt-2.5 font-display text-[17px] leading-[1.7] text-ink-2">
                    Dividing{" "}
                    <code className="rounded-[4px] border border-line bg-sunken px-1 py-0.5 font-mono text-[0.82em] text-ink">
                      QK^T
                    </code>{" "}
                    by{" "}
                    <code className="rounded-[4px] border border-line bg-sunken px-1 py-0.5 font-mono text-[0.82em] text-ink">
                      sqrt(d_k)
                    </code>{" "}
                    prevents <mark className="ll-mark">softmax saturation</mark> during training
                    <CitationChip
                      citation={SPECIMEN_CITATIONS[1].ref}
                      excerpt={SPECIMEN_CITATIONS[1].excerpt}
                    />
                    <CitationChip
                      citation={SPECIMEN_CITATIONS[2].ref}
                      excerpt={SPECIMEN_CITATIONS[2].excerpt}
                    />
                    , keeping gradients stable across deep encoder stacks.
                  </p>

                  <div className="mt-4 rounded-[8px] border border-line bg-rail p-3">
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-ink-muted">
                      <span>CS224N Lecture Transcript</span>
                      <span className="tabular-nums">12:41</span>
                    </div>
                    <p className="mt-1 text-[13px] leading-snug text-ink-2">
                      “Scaling restores unit variance prior to softmax so backpropagation stays conditioned.”
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                    <span className="font-mono text-[11px] text-ink-muted">
                      Notes · Cards · Quiz · Tutor
                    </span>
                    <Link
                      href={`/study/${DEMO_STUDY_SET_ID}`}
                      className="ll-touch-target inline-flex items-center gap-1 text-[13px] font-medium text-ink hover:underline"
                    >
                      <span>Open sample notebook</span>
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </Link>
                  </div>
                </PaperCard>

                {/* Bottom fade cap under 1024px if clipped */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[var(--ll-canvas)] to-transparent lg:hidden"
                />
              </div>
            </motion.div>
          </div>
        </section>

        {/* Study Library Section */}
        <section
          id="study-library"
          className="mx-auto max-w-[1280px] px-4 pb-16 sm:px-6"
        >
          {/* Library Section Heading */}
          <div className="mb-4 mt-4 flex items-baseline justify-between border-b border-line pb-3">
            <h2 className="font-display text-[24px] font-medium leading-[1.15] tracking-[-0.012em] text-ink lg:text-[28px]">
              Your study notebooks
            </h2>
            <span className="font-mono text-xs text-ink-muted tabular-nums">
              {studySets.length} {studySets.length === 1 ? "notebook" : "notebooks"}
            </span>
          </div>

          {!userEmail && guestNotebookCount > 0 && (
            <div className="mb-4 flex max-h-[44px] flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[var(--ll-warning-border)] bg-[var(--ll-warning-bg)] px-4 py-2 text-[13px] text-warning">
              <p>
                {guestNotebookCount} notebook{guestNotebookCount === 1 ? "" : "s"} saved in this browser. Sign in to keep them synced.
              </p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setOpenMenuId(null);
                  setAuthOpen(true);
                }}
              >
                Sign in to save
              </Button>
            </div>
          )}

          {libraryError && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[var(--ll-error-border)] bg-[var(--ll-error-bg)] px-4 py-3 text-[13px] text-error">
              <p className="flex items-center gap-2">
                <XCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                <span>{libraryError}</span>
              </p>
              <Button type="button" variant="secondary" size="sm" onClick={loadWorkspaceData}>
                Retry
              </Button>
            </div>
          )}

          {/* Library Toolbar */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                strokeWidth={1.5}
              />
              <input
                type="search"
                aria-label="Search notebooks"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notebooks..."
                className="h-9 w-full rounded-[8px] border border-line bg-card pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted transition-colors hover:border-line-hover focus:border-[var(--ll-focus)] focus:outline-none focus-visible:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="library-sort"
                className="text-[13px] font-medium text-ink-muted"
              >
                Sort
              </label>
              <select
                id="library-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as LibrarySort)}
                className="h-9 rounded-[8px] border border-line bg-card px-3 text-sm text-ink transition-colors hover:border-line-hover focus:border-[var(--ll-focus)] focus:outline-none"
              >
                <option value="recent">Recently updated</option>
                <option value="title">Title A–Z</option>
                <option value="sources">Most sources</option>
              </select>
            </div>
          </div>

          {libraryLoading && studySets.length === 0 ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  aria-hidden="true"
                  className="flex min-h-[148px] flex-col justify-between rounded-[12px] border border-line bg-card p-5 shadow-paper-1"
                >
                  <div className="space-y-3">
                    <div className="ll-skeleton h-3 w-28 rounded-[6px]" />
                    <div className="ll-skeleton h-5 w-4/5 rounded-[6px]" />
                    <div className="ll-skeleton h-3.5 w-full rounded-[6px]" />
                  </div>
                  <div className="ll-skeleton h-3 w-24 rounded-[6px]" />
                </div>
              ))}
            </div>
          ) : filteredSets.length === 0 ? (
            <div className="py-14 text-center">
              <BookOpen className="mx-auto mb-3 h-5 w-5 text-ink-muted" strokeWidth={1.5} />
              <h3 className="font-display text-[22px] font-medium text-ink">
                {searchQuery ? "No matching notebooks" : "Your shelf is empty"}
              </h3>
              <p className="mx-auto mt-1 max-w-[44ch] text-sm text-ink-muted">
                {searchQuery
                  ? "Try another keyword or clear your search filter."
                  : "Create a notebook above or inspect the sample lecture workbench."}
              </p>
              <div className="mt-4 flex items-center justify-center gap-2">
                {searchQuery ? (
                  <Button variant="ghost" size="sm" onClick={() => setSearchQuery("")}>
                    Clear search
                  </Button>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      document.getElementById("workbench")?.scrollIntoView({ behavior: "smooth" })
                    }
                  >
                    Try the specimen
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredSets.map((set, idx) => {
                const menuOpen = openMenuId === set.id;
                const cardWrapperProps =
                  !prefersReducedMotion && idx < 9
                    ? {
                        initial: { opacity: 0, y: 6 },
                        animate: { opacity: 1, y: 0 },
                        transition: {
                          duration: 0.2,
                          delay: idx * 0.03,
                          ease: [0.16, 1, 0.3, 1] as const,
                        },
                      }
                    : {};
                return (
                  <motion.div key={set.id} {...cardWrapperProps}>
                    <PaperCard
                      interactive
                      padding="none"
                      shadow={1}
                      className="group relative flex min-h-[148px] flex-col justify-between overflow-visible border-t-[3px] border-t-ink/80"
                    >
                      <div className="flex flex-1 flex-col justify-between p-5">
                        <div>
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <span className="text-xs text-ink-muted">
                              {set.is_demo ? "Sample notebook" : "Notebook"} ·{" "}
                              {formatRelativeDate(set.updated_at || set.created_at)}
                            </span>
                            {!set.is_demo && (
                              <div className="relative">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Actions for ${set.title}`}
                                  aria-expanded={menuOpen}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setOpenMenuId((prev) => (prev === set.id ? null : set.id));
                                  }}
                                >
                                  <MoreHorizontal className="h-4 w-4" strokeWidth={1.5} />
                                </Button>
                                {menuOpen && (
                                  <div
                                    role="menu"
                                    onMouseDown={(e) => e.stopPropagation()}
                                    className="absolute right-0 top-full z-30 mt-1 w-44 rounded-[12px] border border-line bg-popover p-1.5 shadow-paper-3"
                                  >
                                    <Link
                                      href={`/study/${set.id}`}
                                      role="menuitem"
                                      className="flex items-center gap-2 rounded-[6px] px-2.5 py-2 text-[13px] font-medium text-ink transition-colors hover:bg-sunken"
                                    >
                                      <FileText className="h-4 w-4" strokeWidth={1.5} />
                                      <span>Open notebook</span>
                                    </Link>
                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        setPendingDeleteSet(set);
                                      }}
                                      className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-2 text-left text-[13px] font-medium text-error transition-colors hover:bg-[var(--ll-error-bg)]"
                                    >
                                      <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                                      <span>Delete notebook</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          <Link
                            href={`/study/${set.id}`}
                            className="block rounded-[4px] focus-visible:outline-2"
                          >
                            <h3 className="line-clamp-2 font-display text-[20px] font-medium leading-snug text-ink group-hover:underline">
                              {set.title}
                            </h3>
                            {set.description && (
                              <p className="mt-1.5 line-clamp-2 text-[13px] leading-[1.45] text-ink-muted">
                                {set.description}
                              </p>
                            )}
                          </Link>
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-line pt-3 font-mono text-xs text-ink-muted tabular-nums">
                          <span>
                            {set.source_count} {set.source_count === 1 ? "source" : "sources"}
                          </span>
                          <Link
                            href={`/study/${set.id}`}
                            className="inline-flex items-center gap-1 text-ink-2 transition-colors group-hover:text-ink"
                          >
                            <span>Open</span>
                            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </Link>
                        </div>
                      </div>
                    </PaperCard>
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-line bg-canvas py-5">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 font-mono text-xs text-ink-muted sm:px-6 2xl:px-8">
          <div className="flex items-center gap-3">
            <span>Learnloop</span>
            <span>·</span>
            <span>Study Notebook</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/signin" className="ll-touch-target text-ink-2 hover:text-ink hover:underline">
              Account sign in
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              className="ll-touch-target text-ink-2 hover:text-ink hover:underline"
            >
              {theme === "dark" ? "Light paper" : "Dark charcoal"}
            </button>
          </div>
        </div>
      </footer>

      {/* Delete Confirmation Dialog */}
      {pendingDeleteSet && (
        <dialog
          ref={deleteDialogRef}
          onCancel={handleDeleteCancel}
          onClick={handleDeleteBackdrop}
          aria-labelledby="delete-notebook-title"
          className="m-0 mt-auto max-h-[90vh] w-full max-w-none rounded-t-[16px] border border-line bg-popover p-0 text-ink shadow-paper-3 sm:m-auto sm:w-[calc(100%-2rem)] sm:max-w-[440px] sm:rounded-[16px]"
        >
          <div className="p-6">
            <div
              aria-hidden="true"
              className="mx-auto mb-3 h-1 w-9 rounded-full bg-line-strong sm:hidden"
            />
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="delete-notebook-title"
                  className="font-display text-[22px] font-medium text-ink"
                >
                  Delete notebook?
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-2">
                  “{pendingDeleteSet.title}” and its generated notes, flashcards, quiz history, and tutor chat will be permanently removed.
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={Boolean(deletingSetId)}
                onClick={() => setPendingDeleteSet(null)}
                aria-label="Cancel delete"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            </div>
            <div className="mt-5 flex items-center justify-end gap-2 border-t border-line pt-4">
              <Button
                type="button"
                variant="secondary"
                size="md"
                disabled={Boolean(deletingSetId)}
                onClick={() => setPendingDeleteSet(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="md"
                loading={Boolean(deletingSetId)}
                loadingLabel="Deleting…"
                onClick={handleConfirmDeleteNotebook}
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                <span>Delete notebook</span>
              </Button>
            </div>
          </div>
        </dialog>
      )}

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <AuthModal
        open={authOpen}
        guestNotebookCount={guestNotebookCount}
        onClose={() => setAuthOpen(false)}
        onAuthSuccess={loadWorkspaceData}
      />
    </div>
  );
}
