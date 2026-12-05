"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  Mail,
  XCircle,
} from "lucide-react";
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

/**
 * Shared editorial notebook authentication panel supporting password sign-in,
 * account creation, passwordless magic link, password reset, and Google OAuth.
 */
export function AuthPanel({
  nextPath = "/",
  initialError = "",
  compact = false,
  onSuccess,
  onAfterSignOut,
}: AuthPanelProps) {
  const safeNext = sanitizeRedirectPath(nextPath);
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
      setError("Supabase credentials are not configured yet. Guest Studio remains active.");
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
          await claimGuestStudySets().catch(() => null);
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
      await claimGuestStudySets().catch(() => null);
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
      setError("Enter your account email above first so we know where to send the reset link.");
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
        <div className="rounded-[6px] border border-tertiary/35 bg-tertiary-container p-4">
          <div className="flex items-start gap-2.5 text-tertiary">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
            <div className="min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-wider">Signed In</p>
              <p className="mt-0.5 truncate text-sm font-medium text-on-surface">{activeEmail}</p>
            </div>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-on-surface-variant">
            Your Study Notebooks, flashcard mastery ratings, quiz history, and tutor threads are synced.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Link
            href={safeNext}
            onClick={() => onSuccess?.()}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[6px] border border-primary bg-primary-container px-4 py-2 text-sm font-medium text-on-primary transition hover:opacity-90"
          >
            <span>Continue to Learnloop</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          </Link>
          <button
            type="button"
            disabled={signingOut}
            onClick={handleSignOutHere}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[6px] border border-outline-variant bg-surface-container-low px-4 py-2 text-xs font-medium text-on-surface transition hover:border-error/45 hover:bg-error-container hover:text-error disabled:opacity-50"
          >
            {signingOut ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
            ) : (
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
            )}
            <span>{signingOut ? "Signing out…" : "Sign Out"}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {!compact && (
        <div className="border-b border-outline-variant pb-3">
          <h2 className="font-serif text-xl font-semibold text-on-surface">
            {mode === "signin"
              ? "Sign in to your notebook"
              : mode === "signup"
                ? "Create your study account"
                : "Sign in with a magic link"}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-on-surface-variant">
            {mode === "signin"
              ? "Access synced study sets, mastery progress, and quiz reviews."
              : mode === "signup"
                ? "Guest Study Sets created in this browser transfer into your new account."
                : "Receive a passwordless sign-in link in your inbox."}
          </p>
        </div>
      )}

      {/* Mode Tabs */}
      <div className="grid grid-cols-3 gap-1.5" role="tablist" aria-label="Authentication mode">
        {(
          [
            { id: "signin", label: "Sign In", mobileLabel: "Sign In" },
            { id: "signup", label: "Create Account", mobileLabel: "Sign Up" },
            { id: "magic", label: "Magic Link", mobileLabel: "Magic Link" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={mode === item.id}
            onClick={() => {
              setMode(item.id);
              setError("");
              setMessage("");
            }}
            className={cn(
              "min-h-9 whitespace-nowrap rounded-[6px] border px-2 py-1.5 text-xs font-medium transition",
              mode === item.id
                ? "border-primary bg-primary-container text-on-primary"
                : "border-outline-variant bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
            )}
          >
            <span className="sm:hidden">{item.mobileLabel}</span>
            <span className="hidden sm:inline">{item.label}</span>
          </button>
        ))}
      </div>

      {!configured && (
        <p className="flex items-start gap-2 rounded-[6px] border border-warning/35 bg-warning-container p-2.5 text-xs text-warning">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
          <span>Supabase URL/Anon key not configured in environment — Guest mode remains fully active.</span>
        </p>
      )}

      {error && (
        <p className="flex items-start gap-2 rounded-[6px] border border-error/40 bg-error-container p-2.5 text-xs text-error">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
          <span>{error}</span>
        </p>
      )}

      {message && (
        <p className="flex items-start gap-2 rounded-[6px] border border-tertiary/40 bg-tertiary-container p-2.5 text-xs text-tertiary">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
          <span>{message}</span>
        </p>
      )}

      {/* Primary OAuth Option */}
      <button
        type="button"
        disabled={!configured || oauthLoading || loading}
        onClick={handleGoogleOAuth}
        className="flex min-h-11 w-full items-center justify-center gap-2.5 rounded-[6px] border border-outline-variant bg-surface-container-low px-4 py-2 text-sm font-medium text-on-surface transition hover:bg-surface-container-high disabled:cursor-not-allowed disabled:opacity-55"
      >
        {oauthLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
        ) : (
          <GoogleMark />
        )}
        <span>{oauthLoading ? "Redirecting to Google…" : "Continue with Google"}</span>
      </button>

      <div className="flex items-center gap-3" aria-hidden="true">
        <div className="h-px flex-1 bg-outline-variant" />
        <span className="font-mono text-[11px] uppercase tracking-wider text-on-surface-variant">
          or with email
        </span>
        <div className="h-px flex-1 bg-outline-variant" />
      </div>

      {/* Email Form */}
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label
            htmlFor={`auth-email-${compact ? "modal" : "page"}`}
            className="mb-1 block text-xs font-medium text-on-surface-variant"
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
            className="min-h-11 w-full rounded-[6px] border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant"
          />
        </div>

        {mode !== "magic" && (
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label
                htmlFor={`auth-password-${compact ? "modal" : "page"}`}
                className="text-xs font-medium text-on-surface-variant"
              >
                Password
              </label>
              {mode === "signin" && configured && (
                <button
                  type="button"
                  disabled={resetLoading}
                  onClick={handleForgotPassword}
                  className="inline-flex min-h-6 items-center px-1 font-mono text-[11px] text-secondary hover:underline disabled:opacity-50"
                >
                  {resetLoading ? "Sending reset…" : "Forgot password?"}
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
                className="min-h-11 w-full rounded-[6px] border border-outline-variant bg-surface-container-lowest py-2 pl-3 pr-11 text-sm text-on-surface placeholder:text-on-surface-variant"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-[6px] text-on-surface-variant transition hover:bg-surface-container-high hover:text-on-surface"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" strokeWidth={1.5} />
                ) : (
                  <Eye className="h-4 w-4" strokeWidth={1.5} />
                )}
              </button>
            </div>
            {mode === "signup" && (
              <p
                className={cn(
                  "mt-1.5 flex items-center gap-1.5 font-mono text-[11px]",
                  password.length >= 6 ? "text-tertiary" : "text-on-surface-variant"
                )}
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                <span>
                  {password.length >= 6
                    ? "Password length requirement met (6+ chars)"
                    : "Use at least 6 characters"}
                </span>
              </p>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={loading || oauthLoading || !configured}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[6px] border border-primary bg-primary-container px-4 py-2.5 text-sm font-medium text-on-primary transition hover:opacity-90 disabled:cursor-not-allowed disabled:border-outline-variant disabled:bg-surface-container-highest disabled:text-on-surface-variant"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
          ) : mode === "magic" ? (
            <Mail className="h-4 w-4" strokeWidth={1.5} />
          ) : (
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          )}
          <span>
            {loading
              ? mode === "magic"
                ? "Sending link…"
                : "Authenticating…"
              : mode === "signin"
                ? "Sign In with Email"
                : mode === "signup"
                  ? "Create Account"
                  : "Send Magic Sign-In Link"}
          </span>
        </button>
      </form>

      <div className="flex items-start gap-2 rounded-[6px] border border-secondary/30 bg-secondary-container p-2.5 text-xs leading-relaxed text-secondary">
        <BookMarked className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
        <span>Guest notebooks in this browser migrate automatically as soon as you sign in.</span>
      </div>
    </div>
  );
}
