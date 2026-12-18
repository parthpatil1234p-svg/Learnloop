"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  BookOpen,
  Crosshair,
  Download,
  FileText,
  FolderOpen,
  Info,
  Layers,
  MessageSquare,
  MessageSquareText,
  Moon,
  MoreHorizontal,
  PanelLeft,
  RefreshCw,
  Settings,
  Sun,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useTheme } from "@/components/ThemeProvider";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { AuthAccountButton } from "@/components/workspace/AuthAccountButton";
import { BackendStatusPill } from "@/components/workspace/BackendStatusPill";
import { NotesStudio } from "@/components/workspace/NotesStudio";
import { SourcesRail } from "@/components/workspace/SourcesRail";
import { TutorChatDrawer } from "@/components/workspace/TutorChatDrawer";
import { WorkspaceModals } from "@/components/workspace/WorkspaceModals";

const FlashcardsStudio = dynamic(
  () => import("@/components/workspace/FlashcardsStudio").then((m) => m.FlashcardsStudio),
  { ssr: false }
);
const QuizStudio = dynamic(
  () => import("@/components/workspace/QuizStudio").then((m) => m.QuizStudio),
  { ssr: false }
);
import { useModalDialog } from "@/hooks/useDialogDismiss";
import { generateNotes, getStudySetDetail } from "@/lib/api";
import { flashcardsToAnkiCsv, notesToMarkdown, triggerFileDownload } from "@/lib/export";
import type {
  CitationRef,
  FlashcardDeckContent,
  NoteMode,
  StructuredNotesContent,
  StudyArtifactRecord,
  StudySetDetail,
} from "@/lib/types";
import { cn } from "@/lib/utils";

type CenterTab = "notes" | "flashcards" | "quiz";
type MobilePane = "sources" | "notes" | "flashcards" | "quiz" | "chat";

const NOTE_MODE_OPTIONS: { id: NoteMode; label: string }[] = [
  { id: "structured_outline", label: "Study Guide" },
  { id: "executive_summary", label: "Executive Summary" },
  { id: "key_concepts", label: "Key Concepts" },
  { id: "eli5_cheatsheet", label: "ELI5 Cheat Sheet" },
];

const CENTER_SEGMENTS: readonly { id: CenterTab; label: string; title: string }[] = [
  { id: "notes", label: "Notes", title: "Notes (1)" },
  { id: "flashcards", label: "Flashcards", title: "Flashcards (2)" },
  { id: "quiz", label: "Quiz", title: "Quiz (3)" },
];

function formatRelativeTime(iso?: string): string {
  if (!iso) return "Sample snapshot";
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "Saved";
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  const absStr = new Date(ts).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  if (diffMin < 1) return `just now (${absStr})`;
  if (diffMin < 60) return `${diffMin}m ago (${absStr})`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h ago (${absStr})`;
  return absStr;
}

export default function StudyWorkspacePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const studySetId = params.id;
  const { theme, toggleTheme } = useTheme();

  const [detail, setDetail] = useState<StudySetDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [centerTab, setCenterTab] = useState<CenterTab>("notes");
  const [visitedTabs, setVisitedTabs] = useState<{ flashcards: boolean; quiz: boolean }>({
    flashcards: false,
    quiz: false,
  });
  const [mobilePane, setMobilePane] = useState<MobilePane>("notes");

  const [selectedNoteMode, setSelectedNoteMode] = useState<NoteMode>("structured_outline");
  const [focusTopic, setFocusTopic] = useState("");
  const [focusDraft, setFocusDraft] = useState("");
  const [appliedFocusTopic, setAppliedFocusTopic] = useState("");
  const [notesLoading, setNotesLoading] = useState(false);
  const [notesError, setNotesError] = useState("");
  const [liveStatusMsg, setLiveStatusMsg] = useState("");

  const [highlightedSourceTitle, setHighlightedSourceTitle] = useState<string | null>(null);
  const [highlightNonce, setHighlightNonce] = useState(0);
  const [completeSourceRequest, setCompleteSourceRequest] = useState<{
    id: string;
    nonce: number;
  } | null>(null);

  const [sourcesCollapsed, setSourcesCollapsed] = useState(false);
  const [tabletSourcesOpen, setTabletSourcesOpen] = useState(false);
  const [tutorOpen, setTutorOpen] = useState(true);
  const [scrolledContent, setScrolledContent] = useState(false);

  const [focusPopoverOpen, setFocusPopoverOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [infoPopoverOpen, setInfoPopoverOpen] = useState(false);
  const [overflowOpen, setOverflowOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  const centerScrollRef = useRef<HTMLDivElement>(null);
  const initializedPaneRef = useRef(false);
  const infoHoverTimerRef = useRef<number | null>(null);
  const toolbarPopoverRef = useRef<HTMLDivElement>(null);

  const {
    dialogRef: overflowDialogRef,
    handleCancel: handleOverflowCancel,
    handleBackdropClick: handleOverflowBackdrop,
  } = useModalDialog(overflowOpen, () => setOverflowOpen(false));

  useEffect(() => {
    const initialTab = new URLSearchParams(window.location.search).get("tab");
    const normalized = initialTab === "cards" ? "flashcards" : initialTab;
    if (normalized === "notes" || normalized === "flashcards" || normalized === "quiz") {
      setCenterTab(normalized);
      setMobilePane(normalized);
      if (normalized === "flashcards" || normalized === "quiz") {
        setVisitedTabs((prev) => ({ ...prev, [normalized]: true }));
      }
    }
  }, []);

  const selectCenterTab = useCallback((nextTab: CenterTab) => {
    setCenterTab(nextTab);
    setMobilePane(nextTab);
    if (nextTab === "flashcards" || nextTab === "quiz") {
      setVisitedTabs((prev) => (prev[nextTab] ? prev : { ...prev, [nextTab]: true }));
    }
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (nextTab === "notes") {
        url.searchParams.delete("tab");
      } else {
        url.searchParams.set("tab", nextTab);
      }
      window.history.replaceState(null, "", url.toString());
    }
  }, []);

  useEffect(() => {
    centerScrollRef.current?.scrollTo({ top: 0 });
    setScrolledContent(false);
  }, [centerTab, mobilePane]);

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.querySelector("dialog[open], [role='dialog']")) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable)
      ) {
        return;
      }
      if (centerTab !== "flashcards") {
        if (e.key === "1") selectCenterTab("notes");
        else if (e.key === "2") selectCenterTab("flashcards");
        else if (e.key === "3") selectCenterTab("quiz");
      }
    };
    window.addEventListener("keydown", onGlobalKey);
    return () => window.removeEventListener("keydown", onGlobalKey);
  }, [centerTab, selectCenterTab]);

  useEffect(() => {
    if (!focusPopoverOpen && !exportMenuOpen && !infoPopoverOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setFocusPopoverOpen(false);
        setExportMenuOpen(false);
        setInfoPopoverOpen(false);
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (toolbarPopoverRef.current && !toolbarPopoverRef.current.contains(e.target as Node)) {
        setFocusPopoverOpen(false);
        setExportMenuOpen(false);
        setInfoPopoverOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onMouseDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onMouseDown);
    };
  }, [focusPopoverOpen, exportMenuOpen, infoPopoverOpen]);

  const loadStudySet = useCallback(async () => {
    try {
      const data = await getStudySetDetail(studySetId);
      setDetail(data);
      setError("");
      if (!initializedPaneRef.current) {
        initializedPaneRef.current = true;
        const ready = data.sources.some((s) => s.status === "ready");
        const needsTranscript = data.sources.some((s) => s.status === "needs_transcript");
        if (!ready && needsTranscript) {
          setMobilePane("sources");
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load Study Set");
    } finally {
      setLoading(false);
    }
  }, [studySetId]);

  const handleSignedOut = async () => {
    try {
      const data = await getStudySetDetail(studySetId);
      setDetail(data);
      setError("");
    } catch {
      router.replace("/");
    }
  };

  useEffect(() => {
    loadStudySet();
  }, [loadStudySet]);

  const handleArtifactCreated = (artifact: StudyArtifactRecord) => {
    setDetail((prev) =>
      prev
        ? {
            ...prev,
            artifacts: [artifact, ...prev.artifacts],
          }
        : prev
    );
  };

  const handleGenerateNotes = async (modeOverride?: NoteMode, topicOverride?: string) => {
    const modeToUse = modeOverride ?? selectedNoteMode;
    const topicToUse = topicOverride ?? focusTopic;
    setSelectedNoteMode(modeToUse);
    setNotesLoading(true);
    setNotesError("");
    setLiveStatusMsg("Regenerating study notes…");
    try {
      const created = await generateNotes(studySetId, modeToUse, topicToUse);
      handleArtifactCreated(created);
      setAppliedFocusTopic(topicToUse);
      setLiveStatusMsg("Study notes updated.");
    } catch (err) {
      setNotesError(err instanceof Error ? err.message : "Failed to generate study notes");
      setLiveStatusMsg("Note generation failed.");
    } finally {
      setNotesLoading(false);
    }
  };

  const handleCitationClick = (cit: CitationRef) => {
    setHighlightedSourceTitle(cit.source_title);
    setHighlightNonce((n) => n + 1);
    if (sourcesCollapsed) setSourcesCollapsed(false);
    if (window.innerWidth >= 1024 && window.innerWidth < 1280) {
      setTabletSourcesOpen(true);
    } else if (window.innerWidth < 1024) {
      setMobilePane("sources");
    }
    setTimeout(() => setHighlightedSourceTitle(null), 1600);
  };

  const closeToolbarOverlays = () => {
    setFocusPopoverOpen(false);
    setExportMenuOpen(false);
    setInfoPopoverOpen(false);
    setOverflowOpen(false);
  };

  const openSettingsModal = () => {
    closeToolbarOverlays();
    setSettingsOpen(true);
  };

  const openAuthModal = () => {
    closeToolbarOverlays();
    setAuthOpen(true);
  };

  if (loading) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading study notebook"
        className="flex h-[100dvh] flex-col overflow-hidden bg-canvas text-ink"
      >
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-line bg-[var(--ll-overlay)] px-4 md:h-12">
          <div className="flex items-center gap-3">
            <div className="ll-skeleton h-7 w-7 rounded-[6px]" />
            <div className="ll-skeleton h-4 w-44 rounded-[6px]" />
            <div className="ll-skeleton hidden h-7 w-56 rounded-[6px] lg:block" />
          </div>
          <div className="flex items-center gap-2">
            <div className="ll-skeleton hidden h-7 w-28 rounded-[6px] lg:block" />
            <div className="ll-skeleton h-7 w-20 rounded-[6px]" />
          </div>
        </header>

        <div className="flex min-h-0 flex-1 overflow-hidden">
          <aside className="hidden w-[280px] shrink-0 border-r border-line bg-rail p-4 xl:block">
            <div className="ll-skeleton mb-4 h-4 w-24 rounded-[6px]" />
            <div className="space-y-3">
              <div className="ll-skeleton h-16 w-full rounded-[8px]" />
              <div className="ll-skeleton h-16 w-full rounded-[8px]" />
              <div className="ll-skeleton h-16 w-full rounded-[8px]" />
            </div>
          </aside>

          <main className="min-w-0 flex-1 overflow-hidden px-5 py-8 sm:px-8 sm:py-10">
            <div className="mx-auto max-w-[72ch] space-y-5">
              <div className="ll-skeleton h-4 w-32 rounded-[6px]" />
              <div className="ll-skeleton h-10 w-3/4 rounded-[8px]" />
              <div className="space-y-2.5 pt-2">
                <div className="ll-skeleton h-4 w-full rounded-[6px]" />
                <div className="ll-skeleton h-4 w-[92%] rounded-[6px]" />
                <div className="ll-skeleton h-4 w-[84%] rounded-[6px]" />
              </div>
              <div className="space-y-3 pt-4">
                <div className="ll-skeleton h-6 w-1/2 rounded-[6px]" />
                <div className="ll-skeleton h-4 w-full rounded-[6px]" />
                <div className="ll-skeleton h-4 w-[88%] rounded-[6px]" />
                <div className="ll-skeleton h-4 w-[76%] rounded-[6px]" />
              </div>
            </div>
          </main>

          <aside className="hidden w-[360px] shrink-0 border-l border-line bg-canvas p-4 lg:block xl:w-[400px]">
            <div className="ll-skeleton mb-4 h-5 w-36 rounded-[6px]" />
            <div className="space-y-2.5">
              <div className="ll-skeleton h-11 w-full rounded-[8px]" />
              <div className="ll-skeleton h-11 w-full rounded-[8px]" />
              <div className="ll-skeleton h-11 w-5/6 rounded-[8px]" />
            </div>
          </aside>
        </div>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 bg-canvas p-6 text-center">
        <p className="text-sm font-medium text-error">{error || "Study notebook not found."}</p>
        <Link
          href="/"
          className="inline-flex h-9 items-center rounded-[8px] border border-primary bg-primary px-4 text-sm font-medium text-primary-ink shadow-paper-1 hover:bg-primary-hover"
        >
          Back to workbench
        </Link>
      </div>
    );
  }

  const hasReadySources = detail.sources.some((s) => s.status === "ready");
  const pendingTranscriptSource = !hasReadySources
    ? detail.sources.find((s) => s.status === "needs_transcript")
    : undefined;

  const noteArtifacts = detail.artifacts.filter((a) => a.artifact_type === "notes");
  const activeNotesArtifact =
    noteArtifacts.find((a) => a.variant === selectedNoteMode) || noteArtifacts[0] || null;
  const activeNotes = activeNotesArtifact
    ? (activeNotesArtifact.content as StructuredNotesContent)
    : null;
  const deckArtifact = detail.artifacts.find((a) => a.artifact_type === "flashcards") || null;
  const activeDeck = deckArtifact ? (deckArtifact.content as FlashcardDeckContent) : null;

  const hasUnsavedNoteConfig =
    Boolean(activeNotes) &&
    (selectedNoteMode !== activeNotes?.mode || focusTopic.trim() !== appliedFocusTopic.trim());

  const applyFocusTopic = () => {
    const trimmed = focusDraft.trim();
    setFocusTopic(trimmed);
    setFocusPopoverOpen(false);
    selectCenterTab("notes");
  };

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-canvas text-ink">
      <div aria-live="polite" className="sr-only">
        {liveStatusMsg}
      </div>

      {/* Single Sticky StudioBar (48px desktop & mobile) */}
      <header
        ref={toolbarPopoverRef}
        className={cn(
          "sticky top-0 z-30 flex h-12 shrink-0 items-center justify-between gap-2 bg-card px-3 transition-[border-color] duration-[120ms]",
          scrolledContent ? "border-b border-line" : "border-b border-line/70"
        )}
      >
        {/* Left Identity + Mode Switcher */}
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <Link
            href="/"
            aria-label="Back to Learnloop workbench"
            title="Learnloop home"
            className="ll-touch-target inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] transition-colors hover:bg-[var(--ll-primary-soft)]"
          >
            <BrandLogo size="xs" markOnly />
          </Link>

          <h1
            title={detail.study_set.title}
            className="min-w-0 flex-[0_1_auto] max-w-[clamp(12ch,30vw,44ch)] truncate font-sans text-[14px] font-semibold text-ink"
          >
            {detail.study_set.title}
          </h1>

          <span aria-hidden="true" className="hidden h-5 w-px bg-line lg:block" />

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setTabletSourcesOpen((prev) => !prev)}
            aria-label="Toggle sources drawer"
            aria-pressed={tabletSourcesOpen}
            className="hidden lg:inline-flex xl:hidden"
          >
            <PanelLeft className="h-4 w-4" strokeWidth={1.5} />
          </Button>

          <div className="hidden lg:flex">
            <SegmentedControl
              items={CENTER_SEGMENTS}
              value={centerTab}
              onChange={selectCenterTab}
              layoutId="studio-mode-switch"
              ariaLabel="Study view"
            />
          </div>
        </div>

        {/* Right Tools Cluster */}
        <div className="flex shrink-0 items-center gap-1">
          {/* Format Select (>=1024px, Notes mode) */}
          {centerTab === "notes" && (
            <select
              aria-label="Study note format"
              value={selectedNoteMode}
              onChange={(e) => {
                const nextMode = e.target.value as NoteMode;
                setSelectedNoteMode(nextMode);
              }}
              className="hidden h-8 w-[120px] rounded-[6px] border border-line bg-card px-2.5 text-[13px] font-medium text-ink transition-colors hover:border-line-hover focus:border-[var(--ll-focus)] focus:outline-none lg:inline-flex xl:w-auto"
            >
              {NOTE_MODE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          )}

          {/* Focus Topic Trigger / Chip (>=1024px) */}
          <div className="relative hidden lg:block">
            {focusTopic ? (
              <div className="inline-flex h-[30px] items-center gap-1 rounded-[6px] border border-line bg-sunken px-2 text-xs text-ink">
                <button
                  type="button"
                  onClick={() => {
                    setFocusDraft(focusTopic);
                    setFocusPopoverOpen((v) => !v);
                    setExportMenuOpen(false);
                    setInfoPopoverOpen(false);
                  }}
                  className="max-w-[12ch] truncate font-medium hover:underline xl:max-w-[18ch]"
                  title={`Focus topic: ${focusTopic}`}
                >
                  Focus: {focusTopic}
                </button>
                <button
                  type="button"
                  aria-label="Clear focus topic"
                  onClick={() => {
                    setFocusTopic("");
                    setFocusDraft("");
                  }}
                  className="rounded-[4px] p-0.5 text-ink-muted hover:bg-card hover:text-ink"
                >
                  <X className="h-3 w-3" strokeWidth={1.5} />
                </button>
              </div>
            ) : (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label="Focus on a topic"
                title="Focus on a topic"
                onClick={() => {
                  setFocusDraft(focusTopic);
                  setFocusPopoverOpen((v) => !v);
                  setExportMenuOpen(false);
                  setInfoPopoverOpen(false);
                }}
                aria-expanded={focusPopoverOpen}
              >
                <Crosshair className="h-4 w-4" strokeWidth={1.5} />
                <span className="hidden xl:inline">Focus</span>
              </Button>
            )}

            {focusPopoverOpen && (
              <div
                role="dialog"
                aria-label="Focus topic"
                className="absolute right-0 top-full z-40 mt-2 w-[320px] rounded-[12px] border border-line bg-popover p-4 shadow-paper-3"
              >
                <p className="text-[13px] font-medium text-ink">
                  Focus topic
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    applyFocusTopic();
                  }}
                  className="mt-2.5 space-y-3"
                >
                  <input
                    type="text"
                    autoFocus
                    aria-label="Focus on a topic (optional)"
                    value={focusDraft}
                    onChange={(e) => setFocusDraft(e.target.value)}
                    placeholder="Focus on a topic (optional)"
                    className="h-10 w-full rounded-[8px] border border-line bg-card px-3 text-sm text-ink placeholder:text-ink-muted focus:border-[var(--ll-focus)] focus:outline-none"
                  />
                  <p className="text-[13px] text-ink-muted">
                    Guide note synthesis toward one theorem, formula, or lecture segment.
                  </p>
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setFocusPopoverOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" variant="primary" size="sm">
                      Apply
                    </Button>
                  </div>
                </form>
              </div>
            )}
          </div>

          {/* Regenerate Ghost Button (>=1024px) */}
          <div className="hidden lg:block">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={notesLoading || !hasReadySources}
              onClick={() => {
                selectCenterTab("notes");
                handleGenerateNotes();
              }}
              aria-label="Regenerate notes"
              title={
                hasUnsavedNoteConfig
                  ? "Format or focus changed — click to regenerate notes"
                  : "Regenerate notes"
              }
            >
              <RefreshCw
                className={cn("h-4 w-4", notesLoading && "animate-spin")}
                strokeWidth={1.5}
              />
            </Button>
          </div>

          {/* Export Menu Button (>=1024px) */}
          <div className="relative hidden lg:block">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Export study material"
              aria-expanded={exportMenuOpen}
              title="Export"
              onClick={() => {
                setExportMenuOpen((v) => !v);
                setFocusPopoverOpen(false);
                setInfoPopoverOpen(false);
              }}
            >
              <Download className="h-4 w-4" strokeWidth={1.5} />
            </Button>
            {exportMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full z-40 mt-2 w-56 rounded-[12px] border border-line bg-popover p-1.5 shadow-paper-3"
              >
                <button
                  type="button"
                  role="menuitem"
                  disabled={!activeNotes}
                  onClick={() => {
                    if (activeNotes) {
                      triggerFileDownload(
                        `${activeNotes.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.md`,
                        notesToMarkdown(activeNotes),
                        "text/markdown;charset=utf-8"
                      );
                    }
                    setExportMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-2 text-left text-[13px] font-medium text-ink transition-colors hover:bg-sunken disabled:text-ink-disabled"
                >
                  <FileText className="h-4 w-4" strokeWidth={1.5} />
                  <span>Export as Markdown (.md)</span>
                </button>
                {activeDeck && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      triggerFileDownload(
                        `${activeDeck.deck_title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-anki.csv`,
                        flashcardsToAnkiCsv(activeDeck),
                        "text/csv;charset=utf-8"
                      );
                      setExportMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-2 text-left text-[13px] font-medium text-ink transition-colors hover:bg-sunken"
                  >
                    <Layers className="h-4 w-4" strokeWidth={1.5} />
                    <span>Export Anki deck (.csv)</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Info Popover (>=1024px) */}
          <div
            className="relative hidden lg:block"
            onMouseEnter={() => {
              if (infoHoverTimerRef.current) window.clearTimeout(infoHoverTimerRef.current);
              infoHoverTimerRef.current = window.setTimeout(() => setInfoPopoverOpen(true), 250);
            }}
            onMouseLeave={() => {
              if (infoHoverTimerRef.current) window.clearTimeout(infoHoverTimerRef.current);
              infoHoverTimerRef.current = window.setTimeout(() => setInfoPopoverOpen(false), 180);
            }}
          >
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="About this notebook"
              aria-expanded={infoPopoverOpen}
              title="About this notebook"
              onClick={() => {
                setInfoPopoverOpen((v) => !v);
                setFocusPopoverOpen(false);
                setExportMenuOpen(false);
              }}
            >
              <Info className="h-4 w-4" strokeWidth={1.5} />
            </Button>

            {infoPopoverOpen && (
              <div
                role="dialog"
                aria-label="About this notebook"
                className="absolute right-0 top-full z-40 mt-2 w-[320px] rounded-[12px] border border-line bg-popover p-4 shadow-paper-3"
              >
                <p className="text-[13px] font-medium text-ink">
                  Notebook details
                </p>
                <dl className="mt-3 space-y-1.5 font-mono text-xs tabular-nums">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-ink-muted">Model</dt>
                    <dd className="truncate text-ink">
                      {activeNotesArtifact?.model_used || "gemini/gemini-3.5-flash-lite"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-ink-muted">Version</dt>
                    <dd className="text-ink">{activeNotesArtifact?.prompt_version || "v1.0.0"}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-ink-muted">Generated</dt>
                    <dd className="text-ink">
                      {formatRelativeTime(activeNotesArtifact?.created_at)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-ink-muted">Sources</dt>
                    <dd className="text-ink">{detail.sources.length}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-ink-muted">Citations</dt>
                    <dd className="text-ink">{activeNotes?.source_map?.length ?? 0}</dd>
                  </div>
                </dl>
                <p className="mt-3 border-t border-line pt-3 text-[13px] leading-snug text-ink-2">
                  Every claim links to a numbered source. Hover a [1] to preview it.
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="mt-3 w-full"
                  onClick={openSettingsModal}
                >
                  <Settings className="h-3.5 w-3.5" strokeWidth={1.5} />
                  <span>Model & API Keys</span>
                </Button>
              </div>
            )}
          </div>

          {/* Tutor Drawer Toggle (>=1024px) */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Toggle tutor drawer"
            aria-pressed={tutorOpen}
            title="Study Tutor"
            onClick={() => setTutorOpen((v) => !v)}
            className={cn("hidden lg:inline-flex", tutorOpen && "bg-sunken text-ink")}
          >
            <MessageSquareText className="h-4 w-4" strokeWidth={1.5} />
          </Button>

          {/* Theme Toggle (>=1024px) */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            title={theme === "dark" ? "Switch to light notebook mode" : "Switch to warm charcoal mode"}
            className="hidden lg:inline-flex"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.5} />
            )}
          </Button>

          {/* Account (>=1024px) */}
          <div className="hidden lg:flex">
            <AuthAccountButton
              guestLabel="Sign in"
              compact
              onSignInClick={openAuthModal}
              onSignedOut={handleSignedOut}
            />
          </div>

          {/* Backend Status Dot (ALWAYS visible across 375..1440px) */}
          <BackendStatusPill dotOnly />

          {/* Overflow Menu (<1024px) */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="More workspace options"
            onClick={() => {
              closeToolbarOverlays();
              setOverflowOpen(true);
            }}
            className="lg:hidden"
          >
            <MoreHorizontal className="h-4 w-4" strokeWidth={1.5} />
          </Button>
        </div>
      </header>

      {/* Main 3-Pane Workspace */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Left Sources Rail */}
        <div
          className={cn(
            "h-full shrink-0",
            mobilePane === "sources"
              ? "block w-full lg:w-[280px]"
              : "hidden xl:block",
            !sourcesCollapsed ? "xl:w-[280px]" : "xl:w-14"
          )}
        >
          <SourcesRail
            studySetId={studySetId}
            isDemo={detail.study_set.is_demo}
            sources={detail.sources}
            highlightedSourceTitle={highlightedSourceTitle}
            highlightNonce={highlightNonce}
            completeSourceRequest={completeSourceRequest}
            collapsed={sourcesCollapsed}
            onToggleCollapse={() => setSourcesCollapsed((c) => !c)}
            onSourcesChanged={loadStudySet}
          />
        </div>

        {/* Tablet Off-Canvas Sources Overlay (1024..1279px) */}
        {tabletSourcesOpen && (
          <div className="fixed inset-x-0 bottom-0 top-12 z-40 hidden lg:flex xl:hidden">
            <button
              type="button"
              aria-label="Close sources drawer"
              onClick={() => setTabletSourcesOpen(false)}
              className="fixed inset-0 top-12 bg-[var(--ll-scrim)]"
            />
            <div className="relative z-10 h-full w-[280px] shadow-paper-3">
              <SourcesRail
                studySetId={studySetId}
                isDemo={detail.study_set.is_demo}
                sources={detail.sources}
                highlightedSourceTitle={highlightedSourceTitle}
                highlightNonce={highlightNonce}
                completeSourceRequest={completeSourceRequest}
                onSourcesChanged={loadStudySet}
              />
            </div>
          </div>
        )}

        {/* Center Study Column */}
        <main
          className={cn(
            "min-w-0 flex-1 flex-col overflow-hidden bg-canvas",
            mobilePane === "notes" || mobilePane === "flashcards" || mobilePane === "quiz"
              ? "flex"
              : "hidden lg:flex"
          )}
        >
          <div
            ref={centerScrollRef}
            onScroll={(e) => setScrolledContent(e.currentTarget.scrollTop > 8)}
            className="flex-1 overflow-y-auto overscroll-contain px-4 pt-5 pb-24 lg:px-6 lg:pt-8 lg:pb-24"
          >
            <div className="mx-auto max-w-[760px] space-y-6">
              {pendingTranscriptSource && (
                <div className="flex flex-col gap-3 rounded-[12px] border border-[var(--ll-warning-border)] bg-[var(--ll-warning-bg)] p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                      strokeWidth={1.5}
                    />
                    <div className="space-y-0.5 text-[13px] leading-relaxed">
                      <p className="font-medium text-ink">
                        Transcript required for {pendingTranscriptSource.title}
                      </p>
                      <p className="text-ink-2">
                        {pendingTranscriptSource.error_message ||
                          "Automated captions were unavailable. Paste a transcript to unlock notes, flashcards, and quizzes."}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setMobilePane("sources");
                      setCompleteSourceRequest({
                        id: pendingTranscriptSource.id,
                        nonce: Date.now(),
                      });
                    }}
                  >
                    Paste transcript
                  </Button>
                </div>
              )}

              <div className={centerTab === "notes" ? "block" : "hidden"}>
                <NotesStudio
                  notes={activeNotes}
                  activeArtifact={activeNotesArtifact}
                  selectedMode={selectedNoteMode}
                  sources={detail.sources}
                  loading={notesLoading}
                  error={notesError}
                  hasReadySources={hasReadySources}
                  onGenerate={() => handleGenerateNotes()}
                  onCitationClick={handleCitationClick}
                />
              </div>

              {(visitedTabs.flashcards || centerTab === "flashcards") && (
                <div className={centerTab === "flashcards" ? "block" : "hidden"}>
                  <FlashcardsStudio
                    studySetId={studySetId}
                    artifacts={detail.artifacts}
                    initialProgress={detail.flashcard_progress}
                    hasReadySources={hasReadySources}
                    isActive={centerTab === "flashcards" && mobilePane === "flashcards"}
                    onArtifactCreated={handleArtifactCreated}
                    onCitationClick={handleCitationClick}
                  />
                </div>
              )}

              {(visitedTabs.quiz || centerTab === "quiz") && (
                <div className={centerTab === "quiz" ? "block" : "hidden"}>
                  <QuizStudio
                    studySetId={studySetId}
                    artifacts={detail.artifacts}
                    hasReadySources={hasReadySources}
                    onArtifactCreated={handleArtifactCreated}
                    onCitationClick={handleCitationClick}
                  />
                </div>
              )}
            </div>
          </div>
        </main>

        {/* Right Tutor Drawer (docked >=1024px, full tab <1024px) */}
        <div
          className={cn(
            "h-full shrink-0",
            mobilePane === "chat"
              ? "block w-full lg:hidden"
              : tutorOpen
                ? "hidden lg:block lg:w-[340px] xl:w-[400px]"
                : "hidden"
          )}
        >
          <TutorChatDrawer
            studySetId={studySetId}
            initialMessages={detail.chat_messages}
            hasReadySources={hasReadySources}
            onCitationClick={handleCitationClick}
            onClose={() => setTutorOpen(false)}
          />
        </div>
      </div>

      {/* Mobile Bottom Tab Bar (<1024px) */}
      <nav
        aria-label="Workspace sections"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-card lg:hidden"
        style={{
          height: "calc(56px + env(safe-area-inset-bottom))",
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
      >
        {(
          [
            { id: "sources", label: "Sources", Icon: FolderOpen },
            { id: "notes", label: "Notes", Icon: FileText },
            { id: "flashcards", label: "Cards", Icon: Layers },
            { id: "quiz", label: "Quiz", Icon: BookOpen },
            { id: "chat", label: "Tutor", Icon: MessageSquare },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = mobilePane === id;
          return (
            <button
              key={id}
              type="button"
              aria-current={active ? "page" : undefined}
              onClick={() => {
                if (id === "notes" || id === "flashcards" || id === "quiz") {
                  selectCenterTab(id);
                } else {
                  setMobilePane(id);
                }
              }}
              className={cn(
                "relative flex h-14 flex-col items-center justify-center gap-1 transition-colors",
                active ? "text-ink" : "text-ink-muted hover:text-ink"
              )}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-3 top-0 h-[2px] bg-ink"
                />
              )}
              <Icon className="h-5 w-5 shrink-0" strokeWidth={1.5} />
              <span className="text-[11px] font-medium leading-none">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Overflow Sheet (<1280px) */}
      {overflowOpen && (
        <dialog
          ref={overflowDialogRef}
          onCancel={handleOverflowCancel}
          onClick={handleOverflowBackdrop}
          aria-label="Workspace tools"
          className="m-0 mt-auto max-h-[85vh] w-full max-w-none overflow-y-auto rounded-t-[16px] border border-line bg-popover p-0 text-ink shadow-paper-3 sm:m-auto sm:w-[calc(100%-2rem)] sm:max-w-[440px] sm:rounded-[16px]"
        >
          <div className="space-y-4 p-6">
            <div
              aria-hidden="true"
              className="mx-auto mb-2 h-1 w-9 rounded-full bg-line-strong sm:hidden"
            />
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h2 className="font-display text-[20px] font-medium text-ink">Notebook tools</h2>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close tools"
                onClick={() => setOverflowOpen(false)}
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            </div>

            <div className="space-y-3">
              <div>
                <label
                  htmlFor="sheet-note-format"
                  className="mb-1.5 block text-[13px] font-medium text-ink-2"
                >
                  Note format
                </label>
                <select
                  id="sheet-note-format"
                  value={selectedNoteMode}
                  onChange={(e) => setSelectedNoteMode(e.target.value as NoteMode)}
                  className="h-10 w-full rounded-[8px] border border-line bg-card px-3 text-sm text-ink"
                >
                  {NOTE_MODE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="sheet-focus-topic"
                  className="mb-1.5 block text-[13px] font-medium text-ink-2"
                >
                  Focus topic (optional)
                </label>
                <input
                  id="sheet-focus-topic"
                  type="text"
                  value={focusTopic}
                  onChange={(e) => setFocusTopic(e.target.value)}
                  placeholder="Focus on a topic (optional)"
                  className="h-10 w-full rounded-[8px] border border-line bg-card px-3 text-sm text-ink placeholder:text-ink-muted"
                />
              </div>

              <Button
                type="button"
                variant="primary"
                size="lg"
                disabled={!hasReadySources}
                loading={notesLoading}
                loadingLabel="Generating…"
                onClick={() => {
                  setOverflowOpen(false);
                  selectCenterTab("notes");
                  handleGenerateNotes();
                }}
                className="w-full"
              >
                <RefreshCw className="h-4 w-4" strokeWidth={1.5} />
                <span>Regenerate notes</span>
              </Button>
            </div>

            <div className="space-y-1 border-t border-line pt-3">
              {activeNotes && (
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full justify-start"
                  onClick={() => {
                    triggerFileDownload(
                      `${activeNotes.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.md`,
                      notesToMarkdown(activeNotes),
                      "text/markdown;charset=utf-8"
                    );
                    setOverflowOpen(false);
                  }}
                >
                  <Download className="h-4 w-4" strokeWidth={1.5} />
                  <span>Export as Markdown (.md)</span>
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                className="w-full justify-start"
                onClick={openSettingsModal}
              >
                <Settings className="h-4 w-4" strokeWidth={1.5} />
                <span>AI Provider & BYOK</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full justify-start lg:hidden"
                onClick={toggleTheme}
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4" strokeWidth={1.5} />
                ) : (
                  <Moon className="h-4 w-4" strokeWidth={1.5} />
                )}
                <span>{theme === "dark" ? "Switch to light paper" : "Switch to dark charcoal"}</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full justify-start lg:hidden"
                onClick={openAuthModal}
              >
                <Info className="h-4 w-4" strokeWidth={1.5} />
                <span>Account & guest sync</span>
              </Button>
            </div>

            <div className="rounded-[8px] border border-line bg-rail p-3 font-mono text-xs text-ink-muted">
              Model: {activeNotesArtifact?.model_used || "gemini/gemini-3.5-flash-lite"} ·{" "}
              {activeNotesArtifact?.prompt_version || "v1.0.0"}
            </div>
          </div>
        </dialog>
      )}

      <WorkspaceModals
        settingsOpen={settingsOpen}
        onCloseSettings={() => setSettingsOpen(false)}
        authOpen={authOpen}
        onCloseAuth={() => setAuthOpen(false)}
        onAuthSuccess={loadStudySet}
      />
    </div>
  );
}
