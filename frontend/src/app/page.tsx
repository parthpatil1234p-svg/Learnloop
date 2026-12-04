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
  XCircle,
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
    <div className="flex min-h-screen flex-col bg-surface-container-lowest text-on-surface">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-outline-variant bg-surface-container-lowest/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary-container to-secondary p-[1px]">
              <div className="flex h-full w-full items-center justify-center rounded-[7px] bg-surface-container-lowest">
                <Sparkles className="h-4 w-4 text-primary" />
              </div>
            </div>
            <span className="text-lg font-bold tracking-tight text-on-surface">Learnloop</span>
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
              className="rounded-lg p-2 text-on-surface-variant transition hover:bg-surface-container-high hover:text-on-surface"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="AI Provider Settings"
              className="rounded-lg p-2 text-on-surface-variant transition hover:bg-surface-container-high hover:text-on-surface"
            >
              <Settings className="h-4 w-4" />
            </button>
            {userEmail ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-tertiary/30 bg-tertiary-container px-3 py-1.5 font-mono text-xs text-tertiary">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {userEmail.split("@")[0]}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="rounded-lg border border-outline-variant bg-surface-container px-3.5 py-1.5 text-xs font-semibold text-on-surface transition hover:bg-surface-container-high"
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
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-low/90 px-3.5 py-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-tertiary" />
              <span className="font-mono text-[11px] uppercase tracking-wider text-on-surface-variant">
                Obsidian Academic Studio · Zero Login Barrier
              </span>
            </div>

            <h1 className="mx-auto max-w-3xl text-4xl font-bold tracking-tight text-on-surface sm:text-5xl lg:text-6xl">
              Turn lectures, slides, and docs into active mastery
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-on-surface-variant sm:text-lg">
              Drop any YouTube lecture, PDF, PowerPoint deck, or study notes. Learnloop synthesizes citation-grounded notes, 3D active recall flashcards, diagnostic quizzes, and a strict RAG tutor.
            </p>

            {/* Dropzone Card */}
            <div className="mx-auto mt-10 max-w-3xl rounded-2xl border border-outline-variant bg-surface-container-low p-2.5 shadow-2xl">
              <div className="mb-2 grid grid-cols-3 gap-1 rounded-xl bg-surface-container-lowest p-1">
                <button
                  type="button"
                  onClick={() => {
                    setInputMode("youtube");
                    setError("");
                  }}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition sm:text-sm",
                    inputMode === "youtube"
                      ? "bg-surface-container-highest text-on-surface shadow-sm"
                      : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                  )}
                >
                  <PlayCircle className="h-4 w-4 text-secondary" />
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
                      ? "bg-surface-container-highest text-on-surface shadow-sm"
                      : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                  )}
                >
                  <Upload className="h-4 w-4 text-primary" />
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
                      ? "bg-surface-container-highest text-on-surface shadow-sm"
                      : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                  )}
                >
                  <FileText className="h-4 w-4 text-tertiary" />
                  <span>Paste Notes</span>
                </button>
              </div>

              <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest/70 p-5">
                {inputMode === "youtube" && (
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                      <Link2 className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
                      <input
                        type="url"
                        value={youtubeUrl}
                        onChange={(e) => setYoutubeUrl(e.target.value)}
                        placeholder="https://www.youtube.com/watch?v=..."
                        className="w-full rounded-xl border border-outline-variant bg-surface-container py-3 pl-10 pr-4 font-mono text-xs text-on-surface placeholder:text-on-surface-variant"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleLaunchStudySet}
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-primary-container px-5 py-3 text-sm font-semibold text-on-primary transition hover:opacity-90 disabled:opacity-60"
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
                      className="flex w-full flex-col items-center justify-center rounded-xl py-4 text-center transition hover:bg-surface-container-high/40"
                    >
                      <Upload className="mb-2 h-6 w-6 text-primary" />
                      <span className="text-sm font-semibold text-on-surface">
                        {selectedFile
                          ? `Selected: ${selectedFile.name}`
                          : "Choose PDF, PPTX, DOCX, TXT, or SRT/VTT"}
                      </span>
                      <span className="mt-1 font-mono text-xs text-on-surface-variant">
                        Max 15 MB · Scanned PDFs auto-routed through Gemini OCR
                      </span>
                    </button>
                    {selectedFile && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleLaunchStudySet}
                        className="inline-flex items-center gap-2 rounded-xl bg-primary-container px-5 py-2.5 text-sm font-semibold text-on-primary transition hover:opacity-90 disabled:opacity-60"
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
                      className="w-full rounded-xl border border-outline-variant bg-surface-container px-3.5 py-2 text-xs text-on-surface placeholder:text-on-surface-variant"
                    />
                    <textarea
                      rows={3}
                      value={pasteText}
                      onChange={(e) => setPasteText(e.target.value)}
                      placeholder="Paste lecture transcripts, chapter text, or raw notes..."
                      className="w-full rounded-xl border border-outline-variant bg-surface-container p-3 text-xs text-on-surface placeholder:text-on-surface-variant"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleLaunchStudySet}
                        className="inline-flex items-center gap-2 rounded-xl bg-primary-container px-5 py-2.5 text-sm font-semibold text-on-primary transition hover:opacity-90 disabled:opacity-60"
                      >
                        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                        <span>{busy ? "Indexing…" : "Generate Study Set"}</span>
                      </button>
                    </div>
                  </div>
                )}

                {error && (
                  <p className="mt-3 flex items-center justify-center gap-2 rounded-lg border border-error/30 bg-error-container p-2.5 text-xs text-error">
                    <XCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Instant Demo CTA */}
            <div className="mt-7 flex justify-center">
              <RadialGlowButton onClick={() => router.push(`/study/${DEMO_STUDY_SET_ID}`)}>
                <span className="h-2 w-2 animate-pulse rounded-full bg-secondary" />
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
                    <h2 className="flex items-center gap-2 text-base font-bold text-on-surface">
                      <BookOpen className="h-4 w-4 text-secondary" />
                      <span>Structured Notes with Citations</span>
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded border border-tertiary/30 bg-tertiary-container px-2 py-0.5 font-mono text-[10px] text-tertiary">
                      <CheckCircle2 className="h-3 w-3" />
                      GROUNDED
                    </span>
                  </div>
                  <div className="space-y-3 rounded-xl border border-outline-variant bg-surface-container p-4">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-primary">
                      01 · Scaled Dot-Product Attention
                    </p>
                    <p className="text-xs leading-relaxed text-on-surface-variant">
                      Queries and Keys are divided by <code className="font-mono text-secondary">√d_k</code> to stop large logits from saturating softmax gradients{" "}
                      <span className="rounded bg-secondary-container px-1 font-mono text-[10px] text-secondary">
                        [04:10]
                      </span>
                      .
                    </p>
                  </div>
                </div>
                <p className="mt-4 font-mono text-[11px] text-on-surface-variant">
                  4 Modes · Executive Summary, Outline, Concepts, ELI5
                </p>
              </div>
            </GlowBorderCard>

            <GlowBorderCard className="group p-6">
              <div className="flex h-full flex-col justify-between">
                <div>
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-base font-bold text-on-surface">
                      3D Active Recall Flashcards
                    </h2>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-tertiary">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      78% Mastery
                    </span>
                  </div>
                  <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-surface-container-highest">
                    <div className="h-full w-[78%] rounded-full bg-tertiary" />
                  </div>
                  <button
                    type="button"
                    onClick={() => setDemoFlipped((f) => !f)}
                    className="w-full rounded-xl border border-outline-variant bg-surface-container p-4 text-left transition hover:bg-surface-container-high"
                  >
                    <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-secondary">
                      <span>{demoFlipped ? "ANSWER" : "CARD 02 / 08"}</span>
                      <span>Click to flip</span>
                    </div>
                    <p className="text-xs font-medium leading-relaxed text-on-surface">
                      {demoFlipped
                        ? "To keep dot-product variance near 1 so softmax gradients remain healthy during backpropagation."
                        : "Why do Transformers divide QKᵀ by √d_k before Softmax?"}
                    </p>
                  </button>
                </div>
                <div className="mt-4 grid grid-cols-4 gap-1.5 font-mono text-[10px]">
                  <span className="rounded border border-error/35 bg-error-container py-1 text-center text-error">
                    Again
                  </span>
                  <span className="rounded border border-warning/35 bg-warning-container py-1 text-center text-warning">
                    Hard
                  </span>
                  <span className="rounded border border-secondary/35 bg-secondary-container py-1 text-center text-secondary">
                    Good
                  </span>
                  <span className="rounded border border-tertiary/35 bg-tertiary-container py-1 text-center text-tertiary">
                    Easy
                  </span>
                </div>
              </div>
            </GlowBorderCard>

            <GlowBorderCard className="group p-6">
              <div className="flex h-full flex-col justify-between">
                <div>
                  <h2 className="mb-4 text-base font-bold text-on-surface">
                    Diagnostic MCQs & AI Tutor
                  </h2>
                  <div className="space-y-2 rounded-xl border border-outline-variant bg-surface-container p-3.5">
                    <p className="text-xs font-medium text-on-surface">
                      Which mechanism injects token ordering?
                    </p>
                    <div className="flex items-center justify-between rounded-lg border border-tertiary/45 bg-tertiary-container px-3 py-1.5 text-xs font-medium text-tertiary">
                      <span>B. Positional Encoding</span>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    </div>
                    <p className="text-[11px] text-on-surface-variant">
                      Per-option rationales explain why every distractor is wrong.
                    </p>
                  </div>
                </div>
                <p className="mt-4 font-mono text-[11px] text-on-surface-variant">
                  Hybrid pgvector RAG · Strict Grounding & Socratic Mode
                </p>
              </div>
            </GlowBorderCard>
          </div>
        </section>

        {/* Study Library */}
        <section id="study-library" className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-on-surface">
              <FolderOpen className="h-5 w-5 text-primary" />
              <span>Your Study Notebooks</span>
            </h2>
            <span className="font-mono text-xs text-on-surface-variant">{studySets.length} available</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {studySets.map((set) => (
              <Link
                key={set.id}
                href={`/study/${set.id}`}
                className="group flex flex-col justify-between rounded-2xl border border-outline-variant bg-surface-container p-5 transition hover:bg-surface-container-high"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="rounded-full border border-primary/30 bg-primary-container/15 px-2.5 py-0.5 font-mono text-[10px] uppercase text-primary">
                      {set.is_demo ? "Featured Demo" : "Workspace"}
                    </span>
                    <span className="font-mono text-xs text-on-surface-variant">
                      {set.source_count} sources
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-on-surface group-hover:text-primary">
                    {set.title}
                  </h3>
                  {set.description && (
                    <p className="mt-1.5 line-clamp-2 text-xs text-on-surface-variant">
                      {set.description}
                    </p>
                  )}
                </div>
                <div className="mt-4 flex items-center gap-1 text-xs font-semibold text-secondary">
                  <span>Open Workspace</span>
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-outline-variant bg-surface-container-low py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-on-surface-variant sm:flex-row sm:px-6 lg:px-8">
          <span>Learnloop — Obsidian Academic Studio · Hack2skill × PromptWars</span>
          <span className="font-mono">Next.js + Stitch + Vengeance UI + FastAPI + Supabase pgvector</span>
        </div>
      </footer>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onAuthSuccess={loadWorkspaceData} />
    </div>
  );
}
