"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  MailCheck,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { claimGuestStudySets } from "@/lib/api";
import { sanitizeRedirectPath } from "@/lib/authRedirect";
import { isSupabaseConfigured } from "@/lib/env";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type AuthMode = "signin" | "signup" | "magic";

interface AuthPanelProps {
  nextPath?: string;
  initialError?: string;
  compact?: boolean;
  guestNotebookCount?: number;
  onSuccess?: () => void;
  onAfterSignOut?: () => void;
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 shrink-0">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

const AUTH_MODES: readonly { id: AuthMode; label: string }[] = [
  { id: "signin", label: "Sign In" },
  { id: "signup", label: "Sign Up" },
  { id: "magic", label: "Magic Link" },
];

export function AuthPanel({
  nextPath = "/",
  initialError = "",
  compact = false,
  guestNotebookCount,
  onSuccess,
  onAfterSignOut,
}: AuthPanelProps) {
  const safeNext = sanitizeRedirectPath(nextPath);
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [moveGuestNotebooks, setMoveGuestNotebooks] = useState(true);
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [activeEmail, setActiveEmail] = useState<string | null>(null);
  const [error, setError] = useState(initialError);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setError(initialError);
  }, [initialError]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    let mounted = true;
    supabase.auth.getUser().then(({ data }) => {
      if (mounted) {
        setActiveEmail(data.user?.email ?? null);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setActiveEmail(session?.user?.email ?? null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const configured = isSupabaseConfigured();

  const buildCallbackUrl = () =>
    `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase credentials are not configured yet. Guest mode remains active.");
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Enter your email address.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "magic") {
        const { error: otpErr } = await supabase.auth.signInWithOtp({
          email: trimmedEmail,
          options: { emailRedirectTo: buildCallbackUrl() },
        });
        if (otpErr) throw otpErr;
        setMessage(`One-time sign-in link sent to ${trimmedEmail}. Check your inbox to continue.`);
        return;
      }

      if (mode === "signup") {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: { emailRedirectTo: buildCallbackUrl() },
        });
        if (signUpErr) throw signUpErr;
        if (data.session) {
          if (moveGuestNotebooks) {
            await claimGuestStudySets().catch(() => null);
          }
          onSuccess?.();
        } else {
          setMessage(
            `Account created for ${trimmedEmail}. Confirm the email link in your inbox, then sign in.`
          );
        }
        return;
      }

      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });
      if (signInErr) throw signInErr;
      if (moveGuestNotebooks) {
        await claimGuestStudySets().catch(() => null);
      }
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setError("");
    setMessage("");
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Enter your email address first so we know where to send the reset link.");
      return;
    }

    setResetLoading(true);
    try {
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: buildCallbackUrl(),
      });
      if (resetErr) throw resetErr;
      setMessage(`Password reset instructions sent to ${trimmedEmail}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send password reset email");
    } finally {
      setResetLoading(false);
    }
  };

  const handleGoogleOAuth = async () => {
    setError("");
    setMessage("");
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase authentication is not configured in this environment.");
      return;
    }
    setOauthLoading(true);
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: buildCallbackUrl() },
    });
    if (oauthErr) {
      setError(oauthErr.message);
      setOauthLoading(false);
    }
  };

  const handleSignOutHere = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || signingOut) return;
    setSigningOut(true);
    try {
      const { error: outErr } = await supabase.auth.signOut();
      if (outErr) {
        await supabase.auth.signOut({ scope: "local" }).catch(() => null);
      }
      setActiveEmail(null);
      setMessage("Signed out cleanly.");
      onAfterSignOut?.();
    } finally {
      setSigningOut(false);
    }
  };

  if (activeEmail) {
    return (
      <div className="space-y-4">
        <div className="rounded-[12px] border border-[var(--ll-success-border)] bg-[var(--ll-success-bg)] p-4">
          <div className="flex items-start gap-2.5 text-success">
            <MailCheck className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
            <div className="min-w-0">
              <p className="text-xs font-medium text-success">
                Signed in
              </p>
              <p className="mt-0.5 truncate text-sm font-medium text-ink">{activeEmail}</p>
            </div>
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-ink-2">
            Study notebooks, flashcard ratings, quiz attempts, and tutor threads sync automatically.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Link
            href={safeNext}
            onClick={() => onSuccess?.()}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-[8px] border border-primary bg-primary px-4 text-sm font-medium text-primary-ink shadow-paper-1 transition hover:bg-primary-hover"
          >
            <span>Continue</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          </Link>
          <Button
            type="button"
            variant="secondary"
            size="lg"
            disabled={signingOut}
            onClick={handleSignOutHere}
          >
            {signingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
            ) : (
              <LogOut className="h-4 w-4" strokeWidth={1.5} />
            )}
            <span>{signingOut ? "Signing out…" : "Sign out"}</span>
          </Button>
        </div>
      </div>
    );
  }

  const inputBase =
    "h-10 w-full rounded-[8px] border border-line bg-card px-3 text-[15px] text-ink placeholder:text-ink-muted transition-colors hover:border-line-hover focus:border-[var(--ll-focus)] focus:outline-none focus-visible:outline-none focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ll-focus)_18%,transparent)]";

  return (
    <div className="space-y-4">
      {!compact && (
        <div className="border-b border-line pb-3.5">
          <h1 className="font-display text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-ink sm:text-[32px]">
            {mode === "signin"
              ? "Sign in to your notebook"
              : mode === "signup"
                ? "Create your account"
                : "Sign in with a link"}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {mode === "signin"
              ? "Sync notes, flashcard intervals, and quiz history across devices."
              : mode === "signup"
                ? "Save your study sets permanently across sessions."
                : "Receive a passwordless link in your inbox."}
          </p>
        </div>
      )}

      <Button
        type="button"
        variant="secondary"
        size="lg"
        disabled={!configured || oauthLoading || loading}
        onClick={handleGoogleOAuth}
        className="w-full"
      >
        {oauthLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
        ) : (
          <GoogleMark />
        )}
        <span>{oauthLoading ? "Redirecting to Google…" : "Continue with Google"}</span>
      </Button>

      <div className="flex items-center gap-3" aria-hidden="true">
        <div className="h-px flex-1 bg-line" />
        <span className="text-xs text-ink-muted">
          or
        </span>
        <div className="h-px flex-1 bg-line" />
      </div>

      <SegmentedControl
        items={AUTH_MODES}
        value={mode}
        onChange={(next) => {
          setMode(next);
          setError("");
          setMessage("");
        }}
        layoutId={`auth-mode-${compact ? "modal" : "page"}`}
        ariaLabel="Authentication mode"
        className="w-full justify-between"
      />

      {!configured && (
        <p className="flex items-start gap-2 rounded-[8px] border border-[var(--ll-warning-border)] bg-[var(--ll-warning-bg)] p-2.5 text-[13px] text-warning">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
          <span>Supabase auth is not configured in environment — Guest mode remains active.</span>
        </p>
      )}

      {error && (
        <p className="flex items-start gap-2 rounded-[8px] border border-[var(--ll-error-border)] bg-[var(--ll-error-bg)] p-2.5 text-[13px] text-error">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
          <span>{error}</span>
        </p>
      )}

      {message && (
        <p className="flex items-start gap-2 rounded-[8px] border border-[var(--ll-success-border)] bg-[var(--ll-success-bg)] p-2.5 text-[13px] text-success">
          <MailCheck className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
          <span>{message}</span>
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor={`auth-email-${compact ? "modal" : "page"}`}
            className="mb-2 block text-[13px] font-medium text-ink-2"
          >
            Email address
          </label>
          <input
            id={`auth-email-${compact ? "modal" : "page"}`}
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="student@university.edu"
            className={inputBase}
          />
        </div>

        {mode !== "magic" && (
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label
                htmlFor={`auth-password-${compact ? "modal" : "page"}`}
                className="text-[13px] font-medium text-ink-2"
              >
                Password
              </label>
              {mode === "signin" && configured && (
                <button
                  type="button"
                  disabled={resetLoading}
                  onClick={handleForgotPassword}
                  className="ll-touch-target inline-flex items-center font-mono text-[11px] text-cite hover:underline disabled:text-ink-disabled"
                >
                  {resetLoading ? "Sending…" : "Forgot password?"}
                </button>
              )}
            </div>
            <div className="relative">
              <input
                id={`auth-password-${compact ? "modal" : "page"}`}
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className={cn(inputBase, "pr-10")}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-1 top-1/2 -translate-y-1/2"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" strokeWidth={1.5} />
                ) : (
                  <Eye className="h-4 w-4" strokeWidth={1.5} />
                )}
              </Button>
            </div>
          </div>
        )}

        <label className="block rounded-[12px] border border-line bg-rail p-3.5 text-left">
          <div className="flex items-start gap-2.5">
            <input
              type="checkbox"
              checked={moveGuestNotebooks}
              onChange={(e) => setMoveGuestNotebooks(e.target.checked)}
              className="mt-1 h-4 w-4 rounded-[4px] border-line accent-[var(--ll-primary)]"
            />
            <div>
              <p className="text-[13px] font-medium text-ink">
                Guest notebooks
              </p>
              <p className="mt-0.5 text-[13px] leading-snug text-ink-2">
                {typeof guestNotebookCount === "number" && guestNotebookCount > 0
                  ? `${guestNotebookCount} notebook${guestNotebookCount === 1 ? "" : "s"} on this device will move to your account.`
                  : "Notebooks on this device will move to your account."}
              </p>
            </div>
          </div>
        </label>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={!configured || oauthLoading}
          loading={loading}
          loadingLabel={mode === "magic" ? "Sending link…" : "Signing in…"}
          className="w-full"
        >
          <span>
            {mode === "magic"
              ? "Send magic link"
              : mode === "signup"
                ? "Create account & move"
                : "Sign in & move"}
          </span>
        </Button>
      </form>
    </div>
  );
}
