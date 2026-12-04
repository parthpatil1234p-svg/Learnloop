"use client";

import { useState } from "react";
import { AlertTriangle, BookMarked, CheckCircle2, Eye, EyeOff, LogIn, X, XCircle } from "lucide-react";
import { useDialogDismiss } from "@/hooks/useDialogDismiss";
import { claimGuestStudySets } from "@/lib/api";
import { isSupabaseConfigured } from "@/lib/env";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthSuccess: () => void;
}

export function AuthModal({ open, onClose, onAuthSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const handleBackdropClick = useDialogDismiss(open, onClose);

  if (!open) return null;

  const configured = isSupabaseConfigured();

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase credentials are not configured yet. You can continue using Guest Studio seamlessly.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "signup") {
        const { data, error: signUpErr } = await supabase.auth.signUp({ email, password });
        if (signUpErr) throw signUpErr;
        if (data.session) {
          await claimGuestStudySets().catch(() => null);
          onAuthSuccess();
          onClose();
        } else {
          setMessage("Account created! Check your inbox to confirm, or sign in once confirmed.");
        }
      } else {
        const { error: signInErr } = await supabase.auth.signInWithPassword({ email, password });
        if (signInErr) throw signInErr;
        await claimGuestStudySets().catch(() => null);
        onAuthSuccess();
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleOAuth = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(window.location.pathname)}`,
      },
    });
  };

  return (
    <div
      onClick={handleBackdropClick}
      className="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-title"
    >
      <div className="w-full max-w-md rounded-[8px] border border-outline-variant bg-surface-container p-6">
        <div className="mb-4 flex items-center justify-between border-b border-outline-variant pb-3">
          <div className="flex items-center gap-2">
            <LogIn className="h-4 w-4 text-primary" strokeWidth={1.5} />
            <h2 id="auth-title" className="font-serif text-xl font-semibold text-on-surface">
              {mode === "signin" ? "Sign in to sync Study Sets" : "Create your Learnloop account"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] text-on-surface-variant transition hover:bg-surface-container-high hover:text-on-surface"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="mb-4 flex items-start gap-2 rounded-[6px] border border-secondary/35 bg-secondary-container p-3 text-xs leading-relaxed text-secondary">
          <BookMarked className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
          <span>Guest Study Sets automatically migrate into your account when you sign in.</span>
        </div>

        {!configured && (
          <p className="mb-3 flex items-start gap-2 rounded-[6px] border border-warning/35 bg-warning-container p-2.5 text-xs text-warning">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span>Supabase URL/Anon key not configured in environment — Guest mode remains fully active.</span>
          </p>
        )}

        {error && (
          <p className="mb-3 flex items-start gap-2 rounded-[6px] border border-error/35 bg-error-container p-2.5 text-xs text-error">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span>{error}</span>
          </p>
        )}
        {message && (
          <p className="mb-3 flex items-start gap-2 rounded-[6px] border border-tertiary/35 bg-tertiary-container p-2.5 text-xs text-tertiary">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span>{message}</span>
          </p>
        )}

        <form onSubmit={handleEmailAuth} className="space-y-3">
          <div>
            <label htmlFor="auth-email" className="mb-1 block font-mono text-xs uppercase tracking-wider text-on-surface-variant">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@university.edu"
              className="min-h-11 w-full rounded-[6px] border border-outline-variant bg-surface-container-lowest px-3 py-2 text-sm text-on-surface placeholder:text-on-surface-variant"
            />
          </div>
          <div>
            <label htmlFor="auth-password" className="mb-1 block font-mono text-xs uppercase tracking-wider text-on-surface-variant">
              Password
            </label>
            <div className="relative">
              <input
                id="auth-password"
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
          </div>

          <button
            type="submit"
            disabled={loading || !configured}
            className="min-h-11 w-full rounded-[6px] border border-primary bg-primary-container py-2.5 text-sm font-medium text-on-primary transition hover:opacity-90 disabled:cursor-not-allowed disabled:border-outline-variant disabled:bg-surface-container-highest disabled:text-on-surface-variant"
          >
            {loading ? "Authenticating…" : mode === "signin" ? "Sign In" : "Create Account"}
          </button>
        </form>

        {configured && (
          <button
            type="button"
            onClick={handleGoogleOAuth}
            className="mt-3 w-full rounded-[6px] border border-outline-variant bg-surface-container-low py-2.5 text-xs font-medium text-on-surface transition hover:bg-surface-container-high"
          >
            Continue with Google
          </button>
        )}

        <div className="mt-4 text-center text-xs text-on-surface-variant">
          {mode === "signin" ? "New to Learnloop? " : "Already have an account? "}
          <button
            type="button"
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setError("");
              setMessage("");
            }}
            className="font-medium text-secondary hover:underline"
          >
            {mode === "signin" ? "Create an account" : "Sign in"}
          </button>
        </div>
      </div>
    </div>
  );
}
