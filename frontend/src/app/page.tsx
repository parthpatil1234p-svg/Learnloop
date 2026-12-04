"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileText,
  FolderOpen,
  Link2,
  Loader2,
  Moon,
  PlayCircle,
  Settings,
  Sparkles,
  Sun,
  Upload,
} from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import { AnimatedRays } from "@/components/ui/animated-rays";
import { GlowBorderCard } from "@/components/ui/glow-border-card";
import { RadialGlowButton } from "@/components/ui/radial-glow-button";
import { SpotlightNavbar } from "@/components/ui/spotlight-navbar";
import { AuthModal } from "@/components/workspace/AuthModal";
import { BackendStatusPill } from "@/components/workspace/BackendStatusPill";
import { SettingsModal } from "@/components/workspace/SettingsModal";
import {
  createStudySet,
  ingestFileSource,
  ingestTextSource,
  ingestYouTubeSource,
  listStudySets,
} from "@/lib/api";
import { DEMO_STUDY_SET_ID } from "@/lib/demoFallback";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { StudySetSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function HomePage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [inputMode, setInputMode] = useState<"youtube" | "upload" | "paste">("youtube");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [pasteTitle, setPasteTitle] = useState("");
  const [pasteText, setPasteText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [studySets, setStudySets] = useState<StudySetSummary[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [demoFlipped, setDemoFlipped] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadWorkspaceData = async () => {
    const { sets } = await listStudySets();
    setStudySets(sets);
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      const { data } = await supabase.auth.getUser();
      setUserEmail(data.user?.email || null);
    }
  };

  useEffect(() => {
    loadWorkspaceData();
  }, []);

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
        if (pasteText.trim().length < 30) throw new Error("Paste at least 30 characters of study content.");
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
      setError(err instanceof Error ? err.message : "Could not create Study Set");
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/80 backdrop-blur-md dark:border-slate-800/70 dark:bg-[#0a0e17]/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-500 p-[1px]">
              <div className="flex h-full w-full items-center justify-center rounded-[7px] bg-white dark:bg-[#0a0e17]">
                <Sparkles className="h-4 w-4 text-indigo-500 dark:text-indigo-300" />
              </div>
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              Learnloop
            </span>
          </Link>

          <SpotlightNavbar
            items={[
              { label: "Studio", href: "#hero-dropzone" },
              { label: "Capabilities", href: "#bento-showcase" },
              { label: "Study Library", href: "#study-library" },
            ]}
          />

          <div className="flex items-center gap-2">
            <BackendStatusPill />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="AI Provider Settings"
              className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Settings className="h-4 w-4" />
            </button>
            {userEmail ? (
              <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 font-mono text-xs text-emerald-700 dark:text-emerald-300">
                {userEmail.split("@")[0]}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="rounded-lg border border-slate-300 bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-900 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-[#181f2e] dark:text-white dark:hover:bg-[#262a34]"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="studio-grid-bg flex-1">
        <AnimatedRays>
          {/* Hero & Instant Multi-Modal Dropzone */}
          <section
            id="hero-dropzone"
            className="mx-auto max-w-5xl px-4 pb-16 pt-12 text-center sm:px-6 lg:px-8 lg:pt-16"
          >
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-slate-300/80 bg-white/80 px-3.5 py-1 dark:border-slate-800 dark:bg-[#121826]/90">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="font-mono text-[11px] uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Obsidian Academic Studio · Zero Login Barrier
              </span>
            </div>

            <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl lg:text-6xl dark:text-white">
              Turn lectures, slides, and docs into active mastery
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              Drop any YouTube lecture, PDF, PowerPoint deck, or study notes. Learnloop synthesizes citation-grounded notes, 3D active recall flashcards, diagnostic quizzes, and a strict RAG tutor.
            </p>

            {/* Dropzone Card */}
            <div className="mx-auto mt-10 max-w-3xl rounded-2xl border border-slate-200 bg-white/95 p-2.5 shadow-2xl dark:border-slate-800 dark:bg-[#121826]/95">
              <div className="mb-2 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#0a0e17]">
                <button
                  type="button"
                  onClick={() => {
                    setInputMode("youtube");
                    setError("");
                  }}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition sm:text-sm",
                    inputMode === "youtube"
                      ? "bg-white text-slate-950 shadow-sm dark:bg-[#262a34] dark:text-white"
                      : "text-slate-500 hover:text-slate-900 dark:text-slate-400"
                  )}
                >
                  <PlayCircle className="h-4 w-4 text-cyan-500" />
                  <span>YouTube URL</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInputMode("upload");
                    setError("");
                  }}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition sm:text-sm",
                    inputMode === "upload"
                      ? "bg-white text-slate-950 shadow-sm dark:bg-[#262a34] dark:text-white"
                      : "text-slate-500 hover:text-slate-900 dark:text-slate-400"
                  )}
                >
                  <Upload className="h-4 w-4 text-indigo-500" />
                  <span>Upload File</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInputMode("paste");
                    setError("");
                  }}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition sm:text-sm",
                    inputMode === "paste"
                      ? "bg-white text-slate-950 shadow-sm dark:bg-[#262a34] dark:text-white"
                      : "text-slate-500 hover:text-slate-900 dark:text-slate-400"
                  )}
                >
                  <FileText className="h-4 w-4 text-emerald-500" />
                  <span>Paste Notes</span>
                </button>
              </div>

              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-5 dark:border-slate-700/80 dark:bg-[#0a0e17]/70">
                {inputMode === "youtube" && (
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                      <Link2 className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="url"
                        value={youtubeUrl}
                        onChange={(e) => setYoutubeUrl(e.target.value)}
                        placeholder="https://www.youtube.com/watch?v=..."
                        className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-4 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#181f2e] dark:text-white"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleLaunchStudySet}
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
                    >
                      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                      <span>{busy ? "Building Study Set…" : "Generate Study Set"}</span>
                    </button>
                  </div>
                )}

                {inputMode === "upload" && (
                  <div className="space-y-3">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.pptx,.docx,.txt,.md,.srt,.vtt"
                      className="hidden"
                      onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex w-full flex-col items-center justify-center rounded-xl py-4 text-center"
                    >
                      <Upload className="mb-2 h-6 w-6 text-indigo-500" />
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">
                        {selectedFile
                          ? `Selected: ${selectedFile.name}`
                          : "Choose PDF, PPTX, DOCX, TXT, or SRT/VTT"}
                      </span>
                      <span className="mt-1 font-mono text-xs text-slate-500">
                        Max 15 MB · Scanned PDFs auto-routed through Gemini OCR
                      </span>
                    </button>
                    {selectedFile && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleLaunchStudySet}
                        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
                      >
                        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>{busy ? "Parsing & Indexing…" : "Generate Study Set"}</span>
                      </button>
                    )}
                  </div>
                )}

                {inputMode === "paste" && (
                  <div className="space-y-3 text-left">
                    <input
                      type="text"
                      value={pasteTitle}
                      onChange={(e) => setPasteTitle(e.target.value)}
                      placeholder="Topic title (optional)..."
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#181f2e] dark:text-white"
                    />
                    <textarea
                      rows={3}
                      value={pasteText}
                      onChange={(e) => setPasteText(e.target.value)}
                      placeholder="Paste lecture transcripts, chapter text, or raw notes..."
                      className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#181f2e] dark:text-white"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleLaunchStudySet}
                        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
                      >
                        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>{busy ? "Indexing…" : "Generate Study Set"}</span>
                      </button>
                    </div>
                  </div>
                )}

                {error && (
                  <p className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-600 dark:text-rose-300">
                    {error}
                  </p>
                )}
              </div>
            </div>

            {/* Instant Demo CTA */}
            <div className="mt-7 flex justify-center">
              <RadialGlowButton onClick={() => router.push(`/study/${DEMO_STUDY_SET_ID}`)}>
                <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-400" />
                <span>Open Demo Study Set: Transformer Architecture</span>
                <ArrowRight className="h-4 w-4" />
              </RadialGlowButton>
            </div>
          </section>
        </AnimatedRays>

        {/* 3-Column Bento Showcase */}
        <section id="bento-showcase" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <GlowBorderCard className="group p-6">
              <div className="flex h-full flex-col justify-between">
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                      <BookOpen className="h-4 w-4 text-cyan-500" />
                      <span>Structured Notes with Citations</span>
                    </h2>
                    <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-600 dark:text-emerald-300">
                      GROUNDED
                    </span>
                  </div>
                  <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0a0e17]">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-indigo-500">
                      01 · Scaled Dot-Product Attention
                    </p>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      Queries and Keys are divided by <code className="font-mono text-cyan-500">√d_k</code> to stop large logits from saturating softmax gradients{" "}
                      <span className="rounded bg-cyan-500/15 px-1 font-mono text-[10px] text-cyan-500">[04:10]</span>.
                    </p>
                  </div>
                </div>
                <p className="mt-4 font-mono text-[11px] text-slate-500">
                  4 Modes · Executive Summary, Outline, Concepts, ELI5
                </p>
              </div>
            </GlowBorderCard>

            <GlowBorderCard className="group p-6">
              <div className="flex h-full flex-col justify-between">
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      3D Active Recall Flashcards
                    </h2>
                    <span className="font-mono text-[11px] text-emerald-500">78% Mastery</span>
                  </div>
                  <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div className="h-full w-[78%] rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400" />
                  </div>
                  <button
                    type="button"
                    onClick={() => setDemoFlipped((f) => !f)}
                    className="w-full rounded-xl border border-indigo-500/35 bg-slate-50 p-4 text-left transition hover:border-indigo-400 dark:bg-[#181f2e]"
                  >
                    <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-cyan-500">
                      <span>{demoFlipped ? "ANSWER" : "CARD 02 / 08"}</span>
                      <span>Click to flip</span>
                    </div>
                    <p className="text-xs font-medium leading-relaxed text-slate-800 dark:text-slate-100">
                      {demoFlipped
                        ? "To keep dot-product variance near 1 so softmax gradients remain healthy during backpropagation."
                        : "Why do Transformers divide QKᵀ by √d_k before Softmax?"}
                    </p>
                  </button>
                </div>
                <p className="mt-4 font-mono text-[11px] text-slate-500">
                  Confidence Tracking + One-Click Anki .CSV Export
                </p>
              </div>
            </GlowBorderCard>

            <GlowBorderCard className="group p-6">
              <div className="flex h-full flex-col justify-between">
                <div>
                  <h2 className="mb-4 text-base font-bold text-slate-900 dark:text-white">
                    Diagnostic MCQs & AI Tutor
                  </h2>
                  <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-[#0a0e17]">
                    <p className="text-xs font-medium text-slate-900 dark:text-white">
                      Which mechanism injects token ordering?
                    </p>
                    <div className="flex items-center justify-between rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                      <span>B. Positional Encoding</span>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Per-option rationales explain why every distractor is wrong.
                    </p>
                  </div>
                </div>
                <p className="mt-4 font-mono text-[11px] text-slate-500">
                  Hybrid pgvector RAG · Strict Grounding & Socratic Mode
                </p>
              </div>
            </GlowBorderCard>
          </div>
        </section>

        {/* Study Library */}
        <section id="study-library" className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
              <FolderOpen className="h-5 w-5 text-indigo-500" />
              <span>Your Study Notebooks</span>
            </h2>
            <span className="font-mono text-xs text-slate-500">{studySets.length} available</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {studySets.map((set) => (
              <Link
                key={set.id}
                href={`/study/${set.id}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-indigo-500/60 dark:border-slate-800 dark:bg-[#121826]"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 font-mono text-[10px] uppercase text-indigo-600 dark:text-indigo-300">
                      {set.is_demo ? "Featured Demo" : "Workspace"}
                    </span>
                    <span className="font-mono text-xs text-slate-500">
                      {set.source_count} sources
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-indigo-500 dark:text-white">
                    {set.title}
                  </h3>
                  {set.description && (
                    <p className="mt-1.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                      {set.description}
                    </p>
                  )}
                </div>
                <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-cyan-600 dark:text-cyan-400">
                  <span>Open Workspace</span>
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white/70 py-6 dark:border-slate-800/70 dark:bg-[#0a0e17]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <span>Learnloop — Obsidian Academic Studio · Hack2skill × PromptWars</span>
          <span className="font-mono">Next.js + Stitch + Vengeance UI + FastAPI + Supabase pgvector</span>
        </div>
      </footer>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthSuccess={loadWorkspaceData}
      />
    </div>
  );
}
