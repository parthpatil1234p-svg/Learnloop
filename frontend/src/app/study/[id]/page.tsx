"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  Cloud,
  FileText,
  Layers,
  Loader2,
  Moon,
  Settings,
  Sparkles,
  Sun,
} from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import { AuthModal } from "@/components/workspace/AuthModal";
import { BackendStatusPill } from "@/components/workspace/BackendStatusPill";
import { FlashcardsStudio } from "@/components/workspace/FlashcardsStudio";
import { NotesStudio } from "@/components/workspace/NotesStudio";
import { QuizStudio } from "@/components/workspace/QuizStudio";
import { SettingsModal } from "@/components/workspace/SettingsModal";
import { SourcesRail } from "@/components/workspace/SourcesRail";
import { TutorChatDrawer } from "@/components/workspace/TutorChatDrawer";
import { getStudySetDetail } from "@/lib/api";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { CitationRef, StudyArtifactRecord, StudySetDetail } from "@/lib/types";
import { cn } from "@/lib/utils";

type CenterTab = "notes" | "flashcards" | "quiz";
type MobilePane = "sources" | "notes" | "flashcards" | "quiz" | "chat";

export default function StudyWorkspacePage() {
  const params = useParams<{ id: string }>();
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
  const [userEmail, setUserEmail] = useState<string | null>(null);

  const loadStudySet = useCallback(async () => {
    try {
      const data = await getStudySetDetail(studySetId);
      setDetail(data);
      setError("");
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const { data: userData } = await supabase.auth.getUser();
        setUserEmail(userData.user?.email || null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load Study Set");
    } finally {
      setLoading(false);
    }
  }, [studySetId]);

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
      <div className="flex min-h-screen items-center justify-center bg-[#0a0e17] text-slate-200">
        <div className="flex items-center gap-3 font-mono text-sm">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
          <span>Loading Obsidian Study Workspace…</span>
        </div>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-sm font-semibold text-rose-500">{error || "Study Set not found."}</p>
        <Link
          href="/"
          className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
        >
          Back to Learnloop Home
        </Link>
      </div>
    );
  }

  const hasReadySources = detail.sources.some((s) => s.status === "ready");

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      {/* Top Workspace Header */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md dark:border-slate-800/70 dark:bg-[#0a0e17]/90">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/"
            aria-label="Back to home"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0 text-indigo-500" />
            <span className="hidden font-bold tracking-tight text-slate-900 sm:inline dark:text-white">
              Learnloop
            </span>
          </div>
          <span className="hidden text-slate-400 sm:inline">/</span>
          <h1 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
            {detail.study_set.title}
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <BackendStatusPill />
          {detail.offline_preview && (
            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-mono text-[10px] text-amber-600 dark:text-amber-300">
              Offline Demo Preview
            </span>
          )}
          <button
            type="button"
            onClick={() => !userEmail && setAuthOpen(true)}
            className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 font-mono text-[11px] text-slate-600 sm:inline-flex dark:border-slate-800 dark:bg-[#181f2e] dark:text-slate-300"
          >
            <Cloud className="h-3.5 w-3.5 text-cyan-500" />
            <span>{userEmail ? userEmail.split("@")[0] : "Guest Sync"}</span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Settings"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Mobile Pill Switcher (< lg) */}
      <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-slate-200 bg-white px-3 py-2 lg:hidden dark:border-slate-800/70 dark:bg-[#121826]">
        {(
          [
            { id: "sources", label: `Sources (${detail.sources.length})` },
            { id: "notes", label: "Notes" },
            { id: "flashcards", label: "Flashcards" },
            { id: "quiz", label: "MCQ Quiz" },
            { id: "chat", label: "AI Tutor" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setMobilePane(item.id);
              if (item.id === "notes" || item.id === "flashcards" || item.id === "quiz") {
                setCenterTab(item.id);
              }
            }}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
              mobilePane === item.id
                ? "bg-indigo-600 text-white"
                : "bg-slate-100 text-slate-600 dark:bg-[#181f2e] dark:text-slate-300"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Active Citation Toast */}
      {activeCitationNotice && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full border border-cyan-500/40 bg-[#121826]/95 px-4 py-2 font-mono text-xs text-cyan-300 shadow-xl backdrop-blur">
          Cited [{activeCitationNotice.ref}]: {activeCitationNotice.source_title} · {activeCitationNotice.locator}
        </div>
      )}

      {/* 3-Pane Desktop / Responsive Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Sources Rail */}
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

        {/* Center Study Canvas */}
        <main
          className={cn(
            "flex min-w-0 flex-1 flex-col overflow-hidden bg-slate-50 dark:bg-[#0a0e17]",
            mobilePane === "notes" || mobilePane === "flashcards" || mobilePane === "quiz"
              ? "flex"
              : "hidden lg:flex"
          )}
        >
          {/* Desktop Tab Switcher */}
          <div className="hidden shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6 pt-3 lg:flex dark:border-slate-800/70 dark:bg-[#0a0e17]">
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
                      ? "border-indigo-500 text-indigo-600 dark:text-indigo-300"
                      : "border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
            <span className="pb-2 font-mono text-xs text-slate-500">
              {detail.sources.filter((s) => s.status === "ready").length} ready sources indexed
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-8">
            {centerTab === "notes" && (
              <NotesStudio
                studySetId={studySetId}
                artifacts={detail.artifacts}
                hasReadySources={hasReadySources}
                onArtifactCreated={handleArtifactCreated}
                onCitationClick={handleCitationClick}
              />
            )}
            {centerTab === "flashcards" && (
              <FlashcardsStudio
                studySetId={studySetId}
                artifacts={detail.artifacts}
                initialProgress={detail.flashcard_progress}
                hasReadySources={hasReadySources}
                onArtifactCreated={handleArtifactCreated}
                onCitationClick={handleCitationClick}
              />
            )}
            {centerTab === "quiz" && (
              <QuizStudio
                studySetId={studySetId}
                artifacts={detail.artifacts}
                hasReadySources={hasReadySources}
                onArtifactCreated={handleArtifactCreated}
                onCitationClick={handleCitationClick}
              />
            )}
          </div>
        </main>

        {/* Right AI Tutor Drawer */}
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
