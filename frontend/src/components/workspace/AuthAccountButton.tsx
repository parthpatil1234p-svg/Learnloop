"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Cloud, Loader2, LogOut } from "lucide-react";
import { claimGuestStudySets } from "@/lib/api";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface AuthAccountButtonProps {
  guestLabel?: string;
  compact?: boolean;
  onSignInClick: () => void;
  onSignedOut?: () => Promise<void> | void;
}

/**
 * Reactive Supabase auth control rendering either Guest/Sign-In trigger
 * or the signed-in user badge paired with an explicit Sign Out button.
 */
export function AuthAccountButton({
  guestLabel = "Sign In",
  compact = false,
  onSignInClick,
  onSignedOut,
}: AuthAccountButtonProps) {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const claimedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (active) {
        setUserEmail(data.user?.email ?? null);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      setUserEmail(session?.user?.email ?? null);
      if (event === "SIGNED_IN" && session?.user?.id && claimedUserIdRef.current !== session.user.id) {
        claimedUserIdRef.current = session.user.id;
        claimGuestStudySets().catch(() => null);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || signingOut) return;

    setSigningOut(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        await supabase.auth.signOut({ scope: "local" }).catch(() => null);
      }
      claimedUserIdRef.current = null;
      setUserEmail(null);
      await onSignedOut?.();
    } finally {
      setSigningOut(false);
    }
  };

  if (userEmail) {
    const displayName = userEmail.split("@")[0];
    return (
      <div className="flex items-center gap-1.5">
        <span
          title={userEmail}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-[6px] border border-tertiary/35 bg-tertiary-container font-mono text-tertiary",
            compact ? "hidden px-2.5 py-1 text-[11px] sm:inline-flex" : "hidden px-2.5 py-1.5 text-xs sm:inline-flex"
          )}
        >
          {compact ? (
            <Cloud className="h-3.5 w-3.5" strokeWidth={1.5} />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
          )}
          <span className="max-w-[120px] truncate">{displayName}</span>
        </span>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          aria-label="Sign out"
          title={`Sign out (${userEmail})`}
          className={cn(
            "inline-flex min-h-9 items-center gap-1.5 rounded-[6px] border border-outline-variant bg-surface-container font-medium text-on-surface transition hover:border-error/40 hover:bg-error-container hover:text-error disabled:cursor-not-allowed disabled:opacity-50",
            compact ? "px-2.5 py-1 text-[11px]" : "px-3 py-1.5 text-xs"
          )}
        >
          {signingOut ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
          ) : (
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
          )}
          <span className={compact ? "hidden sm:inline" : ""}>
            {signingOut ? "Signing out…" : "Sign Out"}
          </span>
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onSignInClick}
      aria-label={guestLabel}
      className={cn(
        "inline-flex min-h-9 items-center gap-1.5 rounded-[6px] border border-outline-variant bg-surface-container transition hover:bg-surface-container-high",
        compact
          ? "px-2.5 py-1 font-mono text-[11px] text-on-surface-variant hover:text-on-surface"
          : "px-3 py-1.5 text-xs font-medium text-on-surface"
      )}
    >
      {compact && <Cloud className="h-3.5 w-3.5 text-secondary" strokeWidth={1.5} />}
      <span className={compact ? "hidden sm:inline" : ""}>{guestLabel}</span>
    </button>
  );
}
