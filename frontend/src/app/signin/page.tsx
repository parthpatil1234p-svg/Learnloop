"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Layers,
  Loader2,
  Mail,
  Moon,
  Sun,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useTheme } from "@/components/ThemeProvider";
import { AuthPanel } from "@/components/workspace/AuthPanel";
import { sanitizeRedirectPath } from "@/lib/authRedirect";
import { DEMO_STUDY_SET_ID } from "@/lib/demoFallback";

function SignInContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeNext = sanitizeRedirectPath(searchParams.get("next"));
  const urlError = searchParams.get("error") || "";
  const guestContinueHref = safeNext === "/" ? `/study/${DEMO_STUDY_SET_ID}` : safeNext;

  return (
    <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:items-start lg:gap-12 lg:px-8 lg:py-12">
      <div className="order-2 space-y-5 text-left lg:order-1 lg:col-span-5">
        <p className="font-mono text-xs uppercase tracking-[0.08em] text-on-surface-variant">
          Account & Notebook Sync
        </p>
        <h1 className="font-serif text-[2rem] font-semibold leading-[1.14] tracking-[-0.02em] text-on-surface sm:text-[2.45rem]">
          Keep your study notebooks synced across every session.
        </h1>
        <p className="text-base leading-[1.65] text-on-surface-variant">
          Sign in to back up notes, index card ratings, quiz attempts, and grounded tutor conversations. Any notebooks started in Guest Mode move with you automatically.
        </p>

        <div className="space-y-3 rounded-[8px] border border-outline-variant bg-surface-container-low p-4">
          <div className="flex items-start gap-2.5 text-sm text-on-surface">
            <BookMarked className="mt-0.5 h-4 w-4 shrink-0 text-secondary" strokeWidth={1.5} />
            <span>Existing browser guest notebooks claim automatically on login.</span>
          </div>
          <div className="flex items-start gap-2.5 text-sm text-on-surface">
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-secondary" strokeWidth={1.5} />
            <span>Supports password, one-time magic email links, or Google OAuth.</span>
          </div>
          <div className="flex items-start gap-2.5 text-sm text-on-surface">
            <Layers className="mt-0.5 h-4 w-4 shrink-0 text-tertiary" strokeWidth={1.5} />
            <span>Flashcard mastery states and missed quiz retries stay intact.</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1">
          <Link
            href={guestContinueHref}
            className="inline-flex min-h-7 items-center gap-1.5 py-1 font-mono text-xs font-medium text-secondary hover:underline"
          >
            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Continue without signing in</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
          </Link>
        </div>
      </div>

      <div className="order-1 lg:order-2 lg:col-span-7">
        <div className="mx-auto w-full max-w-md rounded-[8px] border border-outline-variant bg-surface-container p-6 lg:ml-auto lg:mr-0">
          <AuthPanel
            nextPath={safeNext}
            initialError={urlError}
            onSuccess={() => router.replace(safeNext)}
          />
        </div>
      </div>
    </main>
  );
}

export default function SignInPage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="flex min-h-screen flex-col bg-surface-container-lowest text-on-surface">
      <header className="border-b border-outline-variant bg-surface-container-lowest">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link href="/" aria-label="Learnloop Home" className="inline-flex items-center">
              <BrandLogo size="md" />
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-8 items-center gap-1.5 px-1.5 text-xs font-medium text-on-surface-variant transition hover:text-on-surface"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
              <span className="sm:hidden">Back</span>
              <span className="hidden sm:inline">Back to Workbench</span>
            </Link>
          </div>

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
        </div>
      </header>

      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-primary" strokeWidth={1.5} />
          </div>
        }
      >
        <SignInContent />
      </Suspense>

      <footer className="border-t border-outline-variant bg-surface-container-low py-4">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-on-surface-variant sm:px-6 lg:px-8">
          <span>Learnloop · Editorial Study Notebook</span>
          <span className="font-mono">Password · Magic Link · Google OAuth · Guest Mode</span>
        </div>
      </footer>
    </div>
  );
}
