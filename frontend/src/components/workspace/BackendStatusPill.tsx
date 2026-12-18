"use client";

import { useEffect, useState } from "react";
import { checkBackendHealth } from "@/lib/api";
import { cn } from "@/lib/utils";

interface BackendStatusPillProps {
  dotOnly?: boolean;
  className?: string;
}

export function BackendStatusPill({ dotOnly = false, className }: BackendStatusPillProps) {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let active = true;
    let attempt = 0;

    const ping = async () => {
      const res = await checkBackendHealth();
      if (!active) return;
      if (res?.status === "ok") {
        setOffline(false);
        return;
      }
      attempt += 1;
      if (attempt < 4) {
        setTimeout(ping, attempt * 3000);
      } else {
        setOffline(true);
      }
    };

    ping();
    return () => {
      active = false;
    };
  }, []);

  if (!offline) {
    return null;
  }

  return (
    <span
      role="status"
      aria-label="Offline sample mode"
      title="Server unreachable — interactive sample mode active"
      className={cn(
        "inline-flex h-6 shrink-0 items-center justify-center gap-1.5 rounded-[4px] border border-[var(--ll-warning-border)] bg-[var(--ll-warning-bg)] font-mono text-xs text-warning",
        dotOnly ? "w-6" : "px-2",
        className
      )}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-warning" />
      {!dotOnly && <span className="hidden lg:inline">Offline sample</span>}
    </span>
  );
}
