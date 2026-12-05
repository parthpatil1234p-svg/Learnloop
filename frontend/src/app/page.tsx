"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FilePlus2,
  FileText,
  FolderOpen,
  Layers,
  Link2,
  Loader2,
  Moon,
  PlayCircle,
  Settings,
  Sun,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useTheme } from "@/components/ThemeProvider";
import { AnimatedRays } from "@/components/ui/animated-rays";
import { GlowBorderCard } from "@/components/ui/glow-border-card";
import { RadialGlowButton } from "@/components/ui/radial-glow-button";
import { SpotlightNavbar } from "@/components/ui/spotlight-navbar";
import { AuthAccountButton } from "@/components/workspace/AuthAccountButton";
import { AuthModal } from "@/components/workspace/AuthModal";
import { BackendStatusPill } from "@/components/workspace/BackendStatusPill";
import { SettingsModal } from "@/components/workspace/SettingsModal";
import {
  createStudySet,
  deleteStudySet,
  ingestFileSource,
  ingestTextSource,
  ingestYouTubeSource,
  listStudySets,
} from "@/lib/api";
import { DEMO_STUDY_SET_ID } from "@/lib/demoFallback";
import type { StudySetSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function HomePage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const [inputMode, setInputMode] = useState<"youtube" | "upload" | "paste">("youtube");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [pasteTitle, setPasteTitle] = useState("");
  const [pasteText, setPasteText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [studySets, setStudySets] = useState<StudySetSummary[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingSetId, setDeletingSetId] = useState<string | null>(null);
  const [libraryError, setLibraryError] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [demoFlipped, setDemoFlipped] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadWorkspaceData = async () => {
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
  };

  const handleDeleteNotebook = async (studySetId: string) => {
    setLibraryError("");
    setDeletingSetId(studySetId);
    try {
      await deleteStudySet(studySetId);
      setStudySets((prev) => prev.filter((item) => item.id !== studySetId));
      setConfirmDeleteId(null);
    } catch (err) {
      setLibraryError(err instanceof Error ? err.message : "Could not delete Study Notebook");
    } finally {
      setDeletingSetId(null);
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
      <header className="sticky top-0 z-40 border-b border-outline-variant bg-surface-container-lowest">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link href="/" aria-label="Learnloop Home" className="inline-flex items-center">
              <BrandLogo size="md" />
            </Link>
            <SpotlightNavbar
              items={[
                { label: "Workbench", href: "#workbench" },
                { label: "Inside a Notebook", href: "#inside-notebook" },
                { label: "Study Library", href: "#study-library" },
              ]}
            />
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <BackendStatusPill />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              title={theme === "dark" ? "Switch to light notebook mode" : "Switch to warm charcoal mode"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-transparent text-on-surface-variant transition hover:border-outline-variant hover:bg-surface-container-high hover:text-on-surface"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" strokeWidth={1.5} />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.5} />
              )}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="AI Provider Settings"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] border border-transparent text-on-surface-variant transition hover:border-outline-variant hover:bg-surface-container-high hover:text-on-surface"
            >
              <Settings className="h-4 w-4" strokeWidth={1.5} />
            </button>
            <AuthAccountButton
              guestLabel="Sign In"
              onSignInClick={() => setAuthOpen(true)}
              onSignedOut={loadWorkspaceData}
            />
          </div>
        </div>
      </header>

      <main className="studio-grid-bg flex-1">
        {/* Left-Aligned Dense Study Workbench with Vengeance UI AnimatedRays */}
        <section
          id="workbench"
          className="border-b border-outline-variant"
        >
          <AnimatedRays>
            <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:items-start lg:gap-10 lg:px-8 lg:py-10">
              <div className="text-left lg:col-span-5">
                <p className="font-mono text-xs uppercase tracking-[0.08em] text-on-surface-variant">
                  Study Platform · Source-Grounded Notebook
                </p>
                <h1 className="mt-2.5 font-serif text-[2rem] font-semibold leading-[1.14] tracking-[-0.02em] text-on-surface sm:text-[2.5rem]">
                  Structured notes, index cards, and quizzes from your own readings.
                </h1>
                <p className="mt-3 text-base leading-[1.65] text-on-surface-variant">
                  Paste a YouTube lecture or upload a PDF, PowerPoint deck, or DOCX. Learnloop builds
                  citation-linked outline notes, active recall index cards, MCQ diagnostics, and a tutor
                  strictly grounded in your material.
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <RadialGlowButton onClick={() => router.push(`/study/${DEMO_STUDY_SET_ID}`)}>
                    <BookOpen className="h-4 w-4 text-highlight" strokeWidth={1.5} />
                    <span>Open Sample Notebook</span>
                    <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                  </RadialGlowButton>
                  <span className="font-mono text-xs text-on-surface-variant">
                    YouTube · PDF · PPTX · DOCX ·{" "}
                    <span className="whitespace-nowrap">No login required</span>
                  </span>
                </div>
              </div>

              {/* Study Source Intake Box inside GlowBorderCard */}
              <div className="lg:col-span-7">
                <GlowBorderCard className="p-4 sm:p-5">
                <div className="mb-3 grid grid-cols-3 gap-1.5 border-b border-outline-variant pb-3">
                  <button
                    type="button"
                    onClick={() => {
                      setInputMode("youtube");
                      setError("");
                    }}
                    className={cn(
                      "flex min-h-10 items-center justify-center gap-2 rounded-[6px] border px-2 py-2 text-xs font-medium transition sm:text-sm",
                      inputMode === "youtube"
                        ? "border-primary bg-primary-container text-on-primary"
                        : "border-outline-variant bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                    )}
                  >
                    <PlayCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                    <span className="sm:hidden">YouTube</span>
                    <span className="hidden sm:inline">YouTube URL</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInputMode("upload");
                      setError("");
                    }}
                    className={cn(
                      "flex min-h-10 items-center justify-center gap-2 rounded-[6px] border px-2 py-2 text-xs font-medium transition sm:text-sm",
                      inputMode === "upload"
                        ? "border-primary bg-primary-container text-on-primary"
                        : "border-outline-variant bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                    )}
                  >
                    <Upload className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                    <span className="sm:hidden">Upload</span>
                    <span className="hidden sm:inline">Upload File</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInputMode("paste");
                      setError("");
                    }}
                    className={cn(
                      "flex min-h-10 items-center justify-center gap-2 rounded-[6px] border px-2 py-2 text-xs font-medium transition sm:text-sm",
                      inputMode === "paste"
                        ? "border-primary bg-primary-container text-on-primary"
                        : "border-outline-variant bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                    )}
                  >
                    <FileText className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                    <span className="sm:hidden">Paste</span>
                    <span className="hidden sm:inline">Paste Notes</span>
                  </button>
                </div>

                <div className="rounded-[6px] border border-outline-variant bg-surface-container-lowest p-4">
                  {inputMode === "youtube" && (
                    <div className="flex flex-col gap-3 sm:flex-row">
                      <div className="relative flex-1">
                        <Link2
                          className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant"
                          strokeWidth={1.5}
                        />
                        <input
                          type="url"
                          aria-label="YouTube lecture URL"
                          value={youtubeUrl}
                          onChange={(e) => setYoutubeUrl(e.target.value)}
                          placeholder="https://youtube.com/watch?v=..."
                          className="min-h-11 w-full rounded-[6px] border border-outline-variant bg-surface-container py-2.5 pl-9 pr-3 font-mono text-xs text-on-surface placeholder:text-on-surface-variant"
                        />
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleLaunchStudySet}
                        className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-[6px] border border-primary bg-primary-container px-4 py-2.5 text-sm font-medium text-on-primary transition hover:opacity-90 disabled:cursor-not-allowed disabled:border-outline-variant disabled:bg-surface-container-highest disabled:text-on-surface-variant"
                      >
                        {busy ? (
                          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
                        ) : (
                          <FilePlus2 className="h-4 w-4" strokeWidth={1.5} />
                        )}
                        <span>{busy ? "Creating Notebook…" : "Build Study Set"}</span>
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
                        className="flex w-full items-center justify-between gap-3 rounded-[6px] border border-dashed border-outline-variant bg-surface-container px-4 py-4 text-left transition hover:bg-surface-container-high"
                      >
                        <div className="flex items-center gap-3">
                          <Upload className="h-5 w-5 shrink-0 text-secondary" strokeWidth={1.5} />
                          <div>
                            <p className="text-sm font-medium text-on-surface">
                              {selectedFile
                                ? `Selected: ${selectedFile.name}`
                                : "Choose PDF, PPTX, DOCX, TXT, or SRT/VTT"}
                            </p>
                            <p className="mt-0.5 font-mono text-xs text-on-surface-variant">
                              Max 15 MB · Page-by-page OCR enabled for scanned PDFs
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-[6px] border border-outline-variant bg-surface-container-low px-2.5 py-1 font-mono text-xs text-on-surface-variant">
                          Browse
                        </span>
                      </button>
                      {selectedFile && (
                        <div className="flex justify-end">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={handleLaunchStudySet}
                            className="inline-flex min-h-10 items-center gap-2 rounded-[6px] border border-primary bg-primary-container px-4 py-2 text-sm font-medium text-on-primary transition hover:opacity-90 disabled:cursor-not-allowed disabled:border-outline-variant disabled:bg-surface-container-highest disabled:text-on-surface-variant"
                          >
                            {busy && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}
                            <span>{busy ? "Parsing & Indexing…" : "Build Study Set"}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {inputMode === "paste" && (
                    <div className="space-y-3 text-left">
                      <input
                        type="text"
                        aria-label="Study set topic title"
                        value={pasteTitle}
                        onChange={(e) => setPasteTitle(e.target.value)}
                        placeholder="Topic title (optional)..."
                        className="min-h-10 w-full rounded-[6px] border border-outline-variant bg-surface-container px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant"
                      />
                      <textarea
                        rows={4}
                        aria-label="Study material text"
                        value={pasteText}
                        onChange={(e) => setPasteText(e.target.value)}
                        placeholder="Paste lecture transcripts, chapter excerpts, or raw class notes..."
                        className="w-full rounded-[6px] border border-outline-variant bg-surface-container p-3 text-sm leading-relaxed text-on-surface placeholder:text-on-surface-variant"
                      />
                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleLaunchStudySet}
                          className="inline-flex min-h-10 items-center gap-2 rounded-[6px] border border-primary bg-primary-container px-4 py-2 text-sm font-medium text-on-primary transition hover:opacity-90 disabled:cursor-not-allowed disabled:border-outline-variant disabled:bg-surface-container-highest disabled:text-on-surface-variant"
                        >
                          {busy && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />}
                          <span>{busy ? "Indexing Notes…" : "Build Study Set"}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {error && (
                    <p className="mt-3 flex items-center gap-2 rounded-[6px] border border-error/40 bg-error-container p-2.5 text-xs text-error">
                      <XCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                      <span>{error}</span>
                    </p>
                  )}
                </div>
                </GlowBorderCard>
              </div>
            </div>
          </AnimatedRays>
        </section>

        {/* Inside a Study Notebook — 3 Vengeance UI GlowBorderCard Specimens */}
        <section
          id="inside-notebook"
          className="border-b border-outline-variant bg-surface-container-low/65 py-8"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-serif text-2xl font-semibold tracking-[-0.015em] text-on-surface">
                Inside a Study Notebook
              </h2>
              <span className="font-mono text-xs text-on-surface-variant">
                Left Sources · Center Notes / 3D Flashcards / Quiz · Right Grounded Tutor
              </span>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              {/* Specimen 1: Notes */}
              <GlowBorderCard className="p-5">
                <div className="flex h-full flex-col justify-between">
                  <div>
                    <div className="mb-3 flex items-center justify-between border-b border-outline-variant pb-2.5">
                      <h3 className="flex items-center gap-2 font-serif text-lg font-semibold text-on-surface">
                        <BookOpen className="h-4 w-4 text-secondary" strokeWidth={1.5} />
                        <span>Highlighted Notes</span>
                      </h3>
                      <span className="rounded-[4px] border border-tertiary/35 bg-tertiary-container px-2 py-0.5 font-mono text-[11px] font-medium text-tertiary">
                        Citation Linked
                      </span>
                    </div>
                    <div className="rounded-[6px] border border-outline-variant bg-surface-container-lowest p-4">
                      <p className="font-serif text-base font-semibold text-on-surface">
                        01 · Scaled Dot-Product Attention
                      </p>
                      <p className="mt-2 text-sm leading-[1.65] text-on-surface">
                        Dividing{" "}
                        <code className="rounded-[4px] border border-outline-variant bg-surface-container-low px-1 py-0.5 font-mono text-xs">
                          QK^T
                        </code>{" "}
                        by{" "}
                        <code className="rounded-[4px] border border-outline-variant bg-surface-container-low px-1 py-0.5 font-mono text-xs">
                          sqrt(d_k)
                        </code>{" "}
                        prevents <mark className="marker-highlight">softmax saturation</mark> during training{" "}
                        <span className="citation-chip inline-flex items-center px-1.5 py-0.5">
                          [1]
                        </span>
                        .
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 font-mono text-xs text-on-surface-variant">
                    4 Study Formats · Print-ready editorial outlines
                  </p>
                </div>
              </GlowBorderCard>

              {/* Specimen 2: 3D Index Card Flashcards */}
              <GlowBorderCard className="p-5">
                <div className="flex h-full flex-col justify-between">
                  <div>
                    <div className="mb-3 flex items-center justify-between border-b border-outline-variant pb-2.5">
                      <h3 className="flex items-center gap-2 font-serif text-lg font-semibold text-on-surface">
                        <Layers className="h-4 w-4 text-primary" strokeWidth={1.5} />
                        <span>3D Index Flashcards</span>
                      </h3>
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-tertiary">
                        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        78% Mastered
                      </span>
                    </div>
                    <div className="perspective-[1000px]">
                      <motion.div
                        role="button"
                        tabIndex={0}
                        aria-label="Flip sample index flashcard"
                        onClick={() => setDemoFlipped((f) => !f)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setDemoFlipped((f) => !f);
                          }
                        }}
                        animate={{ rotateY: demoFlipped ? 180 : 0 }}
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { type: "spring", stiffness: 240, damping: 24 }
                        }
                        style={{ transformStyle: "preserve-3d" }}
                        className="relative min-h-[132px] w-full cursor-pointer select-none"
                      >
                        <div
                          style={{ backfaceVisibility: "hidden" }}
                          className="absolute inset-0 flex flex-col justify-between rounded-[6px] border border-outline-variant border-t-[3px] border-t-highlight bg-surface-container-lowest p-3.5 text-left"
                        >
                          <div className="flex items-center justify-between border-b border-outline-variant pb-1.5 font-mono text-[11px] text-on-surface-variant">
                            <span>CARD 02 / 08 · SIDE A</span>
                            <span className="text-secondary">Click to flip</span>
                          </div>
                          <p className="my-auto font-serif text-sm leading-[1.45] text-on-surface">
                            Why do Transformers divide QKᵀ by sqrt(d_k) before Softmax?
                          </p>
                        </div>

                        <div
                          style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
                          className="absolute inset-0 flex flex-col justify-between rounded-[6px] border border-outline-variant border-t-[3px] border-t-tertiary bg-surface-container-lowest p-3.5 text-left"
                        >
                          <div className="flex items-center justify-between border-b border-outline-variant pb-1.5 font-mono text-[11px] text-tertiary">
                            <span>ANSWER · SIDE B</span>
                            <span className="text-on-surface-variant">Click to flip</span>
                          </div>
                          <p className="my-auto text-xs leading-[1.55] text-on-surface">
                            To keep dot-product variance near 1 so softmax gradients stay healthy during backpropagation.
                          </p>
                        </div>
                      </motion.div>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-4 gap-1.5 font-mono text-[11px]">
                    <span className="rounded-[6px] border border-error/35 bg-error-container py-1 text-center text-error">
                      Again
                    </span>
                    <span className="rounded-[6px] border border-warning/35 bg-warning-container py-1 text-center text-warning">
                      Hard
                    </span>
                    <span className="rounded-[6px] border border-secondary/35 bg-secondary-container py-1 text-center text-secondary">
                      Good
                    </span>
                    <span className="rounded-[6px] border border-tertiary/35 bg-tertiary-container py-1 text-center text-tertiary">
                      Easy
                    </span>
                  </div>
                </div>
              </GlowBorderCard>

              {/* Specimen 3: Plain MCQ Rows & Grounded Tutor */}
              <GlowBorderCard className="p-5">
                <div className="flex h-full flex-col justify-between">
                  <div>
                    <div className="mb-3 flex items-center justify-between border-b border-outline-variant pb-2.5">
                      <h3 className="font-serif text-lg font-semibold text-on-surface">
                        MCQs & Source Tutor
                      </h3>
                      <span className="citation-chip px-1.5 py-0.5">[04:10]</span>
                    </div>
                    <div className="space-y-2 rounded-[6px] border border-outline-variant bg-surface-container-lowest p-3.5">
                      <p className="text-sm font-medium text-on-surface">
                        Which mechanism injects token order into self-attention?
                      </p>
                      <div className="flex items-center justify-between rounded-[6px] border border-tertiary bg-tertiary-container px-3 py-2 text-xs font-medium text-tertiary">
                        <span>B. Positional Encoding</span>
                        <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                          <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                          Correct
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-on-surface-variant">
                        Every distractor receives an explicit explanation and textbook reference.
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 font-mono text-xs text-on-surface-variant">
                    Strict Grounding Default · Optional Socratic Mode
                  </p>
                </div>
              </GlowBorderCard>
            </div>
          </div>
        </section>

        {/* Study Library */}
        <section id="study-library" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold tracking-[-0.015em] text-on-surface">
              <FolderOpen className="h-5 w-5 text-primary" strokeWidth={1.5} />
              <span>Your Study Notebooks</span>
            </h2>
            <span className="font-mono text-xs text-on-surface-variant">
              {studySets.length} available
            </span>
          </div>

          {libraryError && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-error/40 bg-error-container p-3 text-xs text-error">
              <p className="flex items-center gap-2">
                <XCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                <span>{libraryError}</span>
              </p>
              <button
                type="button"
                onClick={loadWorkspaceData}
                className="min-h-7 rounded-[6px] border border-error bg-surface-container-lowest px-2.5 py-1 text-xs font-medium text-error transition hover:bg-error-container"
              >
                Retry
              </button>
            </div>
          )}

          {libraryLoading && studySets.length === 0 ? (
            <div className="flex items-center gap-2 rounded-[8px] border border-outline-variant bg-surface-container p-5 font-mono text-xs text-on-surface-variant">
              <Loader2 className="h-4 w-4 animate-spin text-primary" strokeWidth={1.5} />
              <span>Loading notebooks…</span>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {studySets.map((set) => {
                const isConfirming = confirmDeleteId === set.id;
                const isDeleting = deletingSetId === set.id;
                return (
                  <div
                    key={set.id}
                    className="group flex flex-col justify-between rounded-[8px] border border-outline-variant bg-surface-container p-5 transition hover:bg-surface-container-high"
                  >
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <span className="rounded-[4px] border border-secondary/35 bg-secondary-container px-2 py-0.5 font-mono text-[11px] uppercase text-secondary">
                        {set.is_demo ? "Sample Notebook" : "Notebook"}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-on-surface-variant">
                          {set.source_count} sources
                        </span>
                        {!set.is_demo && (
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() =>
                              setConfirmDeleteId((prev) => (prev === set.id ? null : set.id))
                            }
                            aria-label={`Delete ${set.title}`}
                            title="Delete notebook"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-outline-variant bg-surface-container-lowest text-on-surface-variant transition hover:border-error/40 hover:bg-error-container hover:text-error disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </button>
                        )}
                      </div>
                    </div>

                    <Link
                      href={`/study/${set.id}`}
                      className="flex flex-1 flex-col justify-between rounded-[4px] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
                    >
                      <div>
                        <h3 className="font-serif text-lg font-semibold leading-snug text-on-surface group-hover:underline">
                          {set.title}
                        </h3>
                        {set.description && (
                          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-on-surface-variant">
                            {set.description}
                          </p>
                        )}
                      </div>
                      {!isConfirming && (
                        <span className="mt-4 inline-flex min-h-6 items-center gap-1.5 py-1 font-mono text-xs font-medium text-secondary group-hover:underline">
                          <span>Open Notebook</span>
                          <ArrowRight
                            className="h-3.5 w-3.5 transition group-hover:translate-x-0.5"
                            strokeWidth={1.5}
                          />
                        </span>
                      )}
                    </Link>

                    {isConfirming && (
                      <div className="mt-4 flex items-center justify-between gap-2 rounded-[6px] border border-error/35 bg-error-container px-3 py-2">
                        <span className="text-xs font-medium text-error">
                          Delete notebook?
                        </span>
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
                            onClick={() => handleDeleteNotebook(set.id)}
                            className="inline-flex min-h-7 items-center gap-1 rounded-[6px] border border-error bg-surface-container-lowest px-2.5 py-1 text-xs font-medium text-error transition hover:bg-error-container disabled:opacity-60"
                          >
                            {isDeleting && <Loader2 className="h-3 w-3 animate-spin" strokeWidth={1.5} />}
                            <span>{isDeleting ? "Deleting…" : "Confirm Delete"}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-outline-variant bg-surface-container-low py-5">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-4 text-xs text-on-surface-variant sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <BrandLogo size="sm" />
            <span className="border-l border-outline-variant pl-3">
              Editorial Study Notebook · Hack2skill × PromptWars
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono">
            <Link href="/signin" className="inline-flex min-h-6 items-center py-1 text-secondary hover:underline">
              Account Sign In
            </Link>
            <span>Notes · Index Flashcards · Diagnostic MCQs · Grounded Tutor</span>
          </div>
        </div>
      </footer>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} onAuthSuccess={loadWorkspaceData} />
    </div>
  );
}
