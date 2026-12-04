"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  FileText,
  FolderOpen,
  Layers,
  Loader2,
  MessageSquare,
  Moon,
  Settings,
  Sun,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useTheme } from "@/components/ThemeProvider";
import { AuthAccountButton } from "@/components/workspace/AuthAccountButton";
import { AuthModal } from "@/components/workspace/AuthModal";
import { BackendStatusPill } from "@/components/workspace/BackendStatusPill";
import { FlashcardsStudio } from "@/components/workspace/FlashcardsStudio";
import { NotesStudio } from "@/components/workspace/NotesStudio";
import { QuizStudio } from "@/components/workspace/QuizStudio";
import { SettingsModal } from "@/components/workspace/SettingsModal";
import { SourcesRail } from "@/components/workspace/SourcesRail";
import { TutorChatDrawer } from "@/components/workspace/TutorChatDrawer";
import { getStudySetDetail } from "@/lib/api";
import type { CitationRef, StudyArtifactRecord, StudySetDetail } from "@/lib/types";
import { cn } from "@/lib/utils";

type CenterTab = "notes" | "flashcards" | "quiz";
type MobilePane = "sources" | "notes" | "flashcards" | "quiz" | "chat";

export default function StudyWorkspacePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const studySetId = params.id;
  const { theme, toggleTheme } = useTheme();

  const [detail, setDetail] = useState<StudySetDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [centerTab, setCenterTab] = useState<CenterTab>("notes");
  const [mobilePane, setMobilePane] = useState<MobilePane>("notes");
  const [highlightedSourceTitle, setHighlightedSourceTitle] = useState<string | null>(null);
  const [activeCitationNotice, setActiveCitationNotice] = useState<CitationRef | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  const loadStudySet = useCallback(async () => {
    try {
      const data = await getStudySetDetail(studySetId);
      setDetail(data);
      setError("");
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

  const handleCitationClick = (cit: CitationRef) => {
    setHighlightedSourceTitle(cit.source_title);
    setActiveCitationNotice(cit);
    setTimeout(() => setHighlightedSourceTitle(null), 2200);
    setTimeout(() => setActiveCitationNotice(null), 4000);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-container-lowest text-on-surface">
        <div className="flex items-center gap-3 font-mono text-sm">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <span>Loading Obsidian Study Workspace…</span>
        </div>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-surface-container-lowest p-6 text-center">
        <p className="text-sm font-semibold text-error">{error || "Study Set not found."}</p>
        <Link
          href="/"
          className="rounded-xl bg-primary-container px-4 py-2 text-xs font-semibold text-on-primary transition hover:opacity-90"
        >
          Back to Learnloop Home
        </Link>
      </div>
    );
  }

  const hasReadySources = detail.sources.some((s) => s.status === "ready");

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-surface-container-lowest text-on-surface">
      {/* Top Workspace Header */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-outline-variant bg-surface-container-low/95 px-2.5 backdrop-blur-md sm:px-4">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-3">
          <Link
            href="/"
            aria-label="Back to home"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-on-surface-variant transition hover:bg-surface-container-high hover:text-on-surface"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <Link href="/" aria-label="Learnloop Home" className="inline-flex shrink-0 items-center">
            <BrandLogo size="sm" compactOnMobile />
          </Link>
          <span className="hidden text-on-surface-variant sm:inline">/</span>
          <h1 className="min-w-0 truncate text-sm font-semibold text-on-surface">{detail.study_set.title}</h1>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <BackendStatusPill />
          {detail.offline_preview && (
            <span
              title="Backend unreachable — showing Offline Demo Preview"
              className="hidden items-center gap-1 rounded-full border border-warning/30 bg-warning-container px-2.5 py-1 font-mono text-[10px] text-warning sm:inline-flex"
            >
              <AlertTriangle className="h-3 w-3 shrink-0" />
              <span>Offline Demo Preview</span>
            </span>
          )}
          <AuthAccountButton
            guestLabel="Guest Sync"
            compact
            onSignInClick={() => setAuthOpen(true)}
            onSignedOut={handleSignedOut}
          />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-on-surface-variant transition hover:bg-surface-container-high hover:text-on-surface"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Settings"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-on-surface-variant transition hover:bg-surface-container-high hover:text-on-surface"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Mobile Pane Switcher (< lg) */}
      <nav
        aria-label="Workspace sections"
        className="grid shrink-0 grid-cols-5 gap-1 border-b border-outline-variant bg-surface-container-low px-2 py-1.5 lg:hidden"
      >
        {(
          [
            { id: "sources", label: `Sources (${detail.sources.length})`, shortLabel: "Sources", Icon: FolderOpen },
            { id: "notes", label: "Notes", shortLabel: "Notes", Icon: FileText },
            { id: "flashcards", label: "Flashcards", shortLabel: "Cards", Icon: Layers },
            { id: "quiz", label: "MCQ Quiz", shortLabel: "Quiz", Icon: BookOpen },
            { id: "chat", label: "AI Tutor", shortLabel: "Tutor", Icon: MessageSquare },
          ] as const
        ).map(({ id, label, shortLabel, Icon }) => (
          <button
            key={id}
            type="button"
            aria-label={label}
            aria-pressed={mobilePane === id}
            onClick={() => {
              setMobilePane(id);
              if (id === "notes" || id === "flashcards" || id === "quiz") {
                setCenterTab(id);
              }
            }}
            className={cn(
              "relative flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-semibold transition",
              mobilePane === id
                ? "bg-primary-container text-on-primary shadow-sm"
                : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate leading-none">
              {id === "sources" ? `${shortLabel} (${detail.sources.length})` : shortLabel}
            </span>
          </button>
        ))}
      </nav>

      {/* Active Citation Toast */}
      {activeCitationNotice && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full border border-secondary/40 bg-surface-container-low/95 px-4 py-2 font-mono text-xs text-secondary shadow-xl backdrop-blur">
          Cited [{activeCitationNotice.ref}]: {activeCitationNotice.source_title} · {activeCitationNotice.locator}
        </div>
      )}

      {/* 3-Pane Desktop / Responsive Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div
          className={cn(
            "h-full w-full shrink-0 lg:block lg:w-[280px]",
            mobilePane === "sources" ? "block" : "hidden"
          )}
        >
          <SourcesRail
            studySetId={studySetId}
            isDemo={detail.study_set.is_demo}
            sources={detail.sources}
            highlightedSourceTitle={highlightedSourceTitle}
            onSourcesChanged={loadStudySet}
          />
        </div>

        <main
          className={cn(
            "flex min-w-0 flex-1 flex-col overflow-hidden bg-surface-container-lowest",
            mobilePane === "notes" || mobilePane === "flashcards" || mobilePane === "quiz"
              ? "flex"
              : "hidden lg:flex"
          )}
        >
          {/* Desktop Tab Switcher */}
          <div className="hidden shrink-0 items-center justify-between border-b border-outline-variant bg-surface-container-lowest px-6 pt-3 lg:flex">
            <div className="flex items-center gap-6" role="tablist">
              {(
                [
                  { id: "notes", label: "Notes", Icon: FileText },
                  { id: "flashcards", label: "Flashcards", Icon: Layers },
                  { id: "quiz", label: "MCQ Quiz", Icon: BookOpen },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={centerTab === id}
                  onClick={() => {
                    setCenterTab(id);
                    setMobilePane(id);
                  }}
                  className={cn(
                    "flex items-center gap-2 border-b-2 pb-3 text-sm font-semibold transition",
                    centerTab === id
                      ? "border-primary text-primary"
                      : "border-transparent text-on-surface-variant hover:text-on-surface"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
            <span className="pb-2 font-mono text-xs text-on-surface-variant">
              {detail.sources.filter((s) => s.status === "ready").length} ready sources indexed
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-8">
            {detail.offline_preview && (
              <div className="mx-auto mb-4 flex max-w-3xl items-center gap-2 rounded-xl border border-warning/30 bg-warning-container px-3 py-2 font-mono text-[11px] text-warning sm:hidden">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>Offline Demo Preview</span>
              </div>
            )}
            <div className={centerTab === "notes" ? "block" : "hidden"}>
              <NotesStudio
                studySetId={studySetId}
                artifacts={detail.artifacts}
                hasReadySources={hasReadySources}
                onArtifactCreated={handleArtifactCreated}
                onCitationClick={handleCitationClick}
              />
            </div>
            <div className={centerTab === "flashcards" ? "block" : "hidden"}>
              <FlashcardsStudio
                studySetId={studySetId}
                artifacts={detail.artifacts}
                initialProgress={detail.flashcard_progress}
                hasReadySources={hasReadySources}
                onArtifactCreated={handleArtifactCreated}
                onCitationClick={handleCitationClick}
              />
            </div>
            <div className={centerTab === "quiz" ? "block" : "hidden"}>
              <QuizStudio
                studySetId={studySetId}
                artifacts={detail.artifacts}
                hasReadySources={hasReadySources}
                onArtifactCreated={handleArtifactCreated}
                onCitationClick={handleCitationClick}
              />
            </div>
          </div>
        </main>

        <div
          className={cn(
            "h-full w-full shrink-0 lg:block lg:w-[360px]",
            mobilePane === "chat" ? "block" : "hidden"
          )}
        >
          <TutorChatDrawer
            studySetId={studySetId}
            initialMessages={detail.chat_messages}
            hasReadySources={hasReadySources}
            onCitationClick={handleCitationClick}
          />
        </div>
      </div>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onAuthSuccess={loadStudySet} />
    </div>
  );
}
