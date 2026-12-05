"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Clock, WifiOff } from "lucide-react";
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
        className="hidden items-center gap-1.5 rounded-[6px] border border-tertiary/35 bg-tertiary-container px-2.5 py-1 font-mono text-[11px] font-medium text-tertiary lg:inline-flex"
      >
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
        <span>{hasAi ? "Engine Ready" : "API Online"}</span>
      </div>
    );
  }

  if (state === "waking") {
    return (
      <div className="hidden items-center gap-1.5 rounded-[6px] border border-warning/35 bg-warning-container px-2.5 py-1 font-mono text-[11px] font-medium text-warning lg:inline-flex">
        <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
        <span>Waking Engine…</span>
      </div>
    );
  }

  return (
    <div
      title="Backend unreachable — Demo Preview remains interactive"
      className="hidden items-center gap-1.5 rounded-[6px] border border-outline-variant bg-surface-container-low px-2.5 py-1 font-mono text-[11px] font-medium text-on-surface-variant lg:inline-flex"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
      <span>Preview Mode</span>
    </div>
  );
}
