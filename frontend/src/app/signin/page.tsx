"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2, Moon, Sun } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useTheme } from "@/components/ThemeProvider";
import { Button } from "@/components/ui/button";
import { PaperCard } from "@/components/ui/paper-card";
import { AuthPanel } from "@/components/workspace/AuthPanel";
import { listStudySets } from "@/lib/api";
import { sanitizeRedirectPath } from "@/lib/authRedirect";
import { DEMO_STUDY_SET_ID } from "@/lib/demoFallback";

function SignInContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeNext = sanitizeRedirectPath(searchParams.get("next"));
  const urlError = searchParams.get("error") || "";
  const guestContinueHref = safeNext === "/" ? `/study/${DEMO_STUDY_SET_ID}` : safeNext;
  const [guestCount, setGuestCount] = useState<number>(0);

  useEffect(() => {
    listStudySets()
      .then(({ sets }) => {
        setGuestCount(sets.filter((s) => !s.is_demo).length);
      })
      .catch(() => null);
  }, []);

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col items-center justify-center px-4 py-10 sm:px-6 2xl:px-8">
      <div className="w-full max-w-[440px] space-y-4">
        <PaperCard padding="blotter" shadow={2} className="rounded-[16px]">
          <AuthPanel
            nextPath={safeNext}
            initialError={urlError}
            guestNotebookCount={guestCount}
            onSuccess={() => router.replace(safeNext)}
          />
        </PaperCard>

        <div className="flex items-center justify-center">
          <Link
            href={guestContinueHref}
            className="ll-touch-target inline-flex items-center gap-1.5 font-mono text-xs text-ink-2 hover:text-ink hover:underline"
          >
            <span>Continue as guest</span>
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function SignInPage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="border-b border-line bg-canvas">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 2xl:px-8">
          <div className="flex items-center gap-3">
            <Link href="/" aria-label="Learnloop Home" className="inline-flex items-center">
              <BrandLogo size="md" />
            </Link>
            <Link
              href="/"
              className="ll-touch-target inline-flex h-8 items-center gap-1.5 rounded-[6px] px-2 text-xs font-medium text-ink-2 transition-colors hover:bg-sunken hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              <span className="sm:hidden">Back</span>
              <span className="hidden sm:inline">Back to workbench</span>
            </Link>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            title={theme === "dark" ? "Switch to light notebook mode" : "Switch to warm charcoal mode"}
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.5} />
            )}
          </Button>
        </div>
      </header>

      <Suspense
        fallback={
          <div className="flex flex-1 items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-ink-muted" strokeWidth={1.5} />
          </div>
        }
      >
        <SignInContent />
      </Suspense>

      <footer className="border-t border-line bg-canvas py-4">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-2 px-4 font-mono text-[11px] text-ink-muted sm:px-6 sm:text-xs 2xl:px-8">
          <span>Learnloop</span>
          <span>Password · Magic link · Google</span>
        </div>
      </footer>
    </div>
  );
}
