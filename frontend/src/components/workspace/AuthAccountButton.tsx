"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, LogOut, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { claimGuestStudySets } from "@/lib/api";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface AuthAccountButtonProps {
  guestLabel?: string;
  compact?: boolean;
  onSignInClick: () => void;
  onSignedOut?: () => Promise<void> | void;
  onAuthUserChange?: (email: string | null) => void;
}

export function AuthAccountButton({
  guestLabel = "Sign in",
  compact = false,
  onSignInClick,
  onSignedOut,
  onAuthUserChange,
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
        const email = data.user?.email ?? null;
        setUserEmail(email);
        onAuthUserChange?.(email);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      const email = session?.user?.email ?? null;
      setUserEmail(email);
      onAuthUserChange?.(email);
      if (
        event === "SIGNED_IN" &&
        session?.user?.id &&
        claimedUserIdRef.current !== session.user.id
      ) {
        claimedUserIdRef.current = session.user.id;
        claimGuestStudySets().catch(() => null);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [onAuthUserChange]);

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
      onAuthUserChange?.(null);
      await onSignedOut?.();
    } finally {
      setSigningOut(false);
    }
  };

  if (userEmail) {
    const initial = userEmail.charAt(0).toUpperCase();
    return (
      <div className="flex items-center gap-1.5">
        <span
          title={userEmail}
          aria-label={`Signed in as ${userEmail}`}
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line-strong bg-rail font-mono text-[11px] font-medium text-ink"
        >
          {initial}
        </span>
        {!compact && (
          <span className="hidden max-w-[110px] truncate text-xs text-ink-2 sm:inline">
            {userEmail.split("@")[0]}
          </span>
        )}
        <Button
          type="button"
          variant={compact ? "ghost" : "secondary"}
          size={compact ? "icon" : "sm"}
          onClick={handleSignOut}
          disabled={signingOut}
          aria-label="Sign out"
          title={`Sign out (${userEmail})`}
        >
          {signingOut ? (
            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
          ) : (
            <LogOut className="h-4 w-4" strokeWidth={1.5} />
          )}
          {!compact && <span className="hidden sm:inline">Sign out</span>}
        </Button>
      </div>
    );
  }

  return (
    <Button
      type="button"
      variant={compact ? "ghost" : "secondary"}
      size={compact ? "icon" : "sm"}
      onClick={onSignInClick}
      aria-label={guestLabel}
      title={guestLabel}
      className={cn(compact && "sm:w-auto sm:px-2.5")}
    >
      <User className="h-4 w-4" strokeWidth={1.5} />
      <span className={compact ? "hidden sm:inline text-xs font-medium" : ""}>{guestLabel}</span>
    </Button>
  );
}
