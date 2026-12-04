"use client";

import { useEffect, useState } from "react";
import { checkBackendHealth } from "@/lib/api";
import type { HealthStatus } from "@/lib/types";

export function BackendStatusPill() {
  const [state, setState] = useState<"waking" | "ready" | "offline">("waking");
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    let active = true;
    let attempt = 0;

    const ping = async () => {
      const res = await checkBackendHealth();
      if (!active) return;
      if (res?.status === "ok") {
        setHealth(res);
        setState("ready");
        return;
      }
      attempt += 1;
      if (attempt < 4) {
        setTimeout(ping, attempt * 3000);
      } else {
        setState("offline");
      }
    };

    ping();
    return () => {
      active = false;
    };
  }, []);

  if (state === "ready") {
    const hasAi =
      health?.providers_configured.gemini ||
      health?.providers_configured.groq ||
      health?.providers_configured.openai;

    return (
      <div
        title={hasAi ? "FastAPI backend & AI providers online" : "Backend online (add API key in Settings or .env)"}
        className="hidden items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-mono text-emerald-700 dark:text-emerald-300 md:inline-flex"
      >
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
        </span>
        <span>{hasAi ? "AI Engine Ready" : "API Online"}</span>
      </div>
    );
  }

  if (state === "waking") {
    return (
      <div className="hidden items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-mono text-amber-700 dark:text-amber-300 md:inline-flex">
        <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
        <span>Waking AI Engine…</span>
      </div>
    );
  }

  return (
    <div
      title="Backend unreachable — Demo Preview remains interactive"
      className="hidden items-center gap-2 rounded-full border border-slate-300 bg-slate-100 px-3 py-1 text-xs font-mono text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 md:inline-flex"
    >
      <span className="h-2 w-2 rounded-full bg-slate-400" />
      <span>Preview Mode</span>
    </div>
  );
}
