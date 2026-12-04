"use client";

import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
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
        className="hidden items-center gap-1.5 rounded-full border border-tertiary/30 bg-tertiary-container px-3 py-1 font-mono text-xs text-tertiary md:inline-flex"
      >
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        <span>{hasAi ? "AI Engine Ready" : "API Online"}</span>
      </div>
    );
  }

  if (state === "waking") {
    return (
      <div className="hidden items-center gap-2 rounded-full border border-warning/30 bg-warning-container px-3 py-1 font-mono text-xs text-warning md:inline-flex">
        <span className="h-2 w-2 animate-pulse rounded-full bg-warning" />
        <span>Waking AI Engine…</span>
      </div>
    );
  }

  return (
    <div
      title="Backend unreachable — Demo Preview remains interactive"
      className="hidden items-center gap-2 rounded-full border border-outline-variant bg-surface-container-high px-3 py-1 font-mono text-xs text-on-surface-variant md:inline-flex"
    >
      <span className="h-2 w-2 rounded-full bg-on-surface-variant" />
      <span>Preview Mode</span>
    </div>
  );
}
