"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, KeyRound, X } from "lucide-react";
import { getByokSettings, saveByokSettings } from "@/lib/api";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const [provider, setProvider] = useState("gemini");
  const [apiKey, setApiKey] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (open) {
      const current = getByokSettings();
      setProvider(current.provider);
      setApiKey(current.apiKey);
      setSavedNotice(false);
    }
  }, [open]);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveByokSettings(apiKey, provider);
    setSavedNotice(true);
    setTimeout(() => onClose(), 650);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="byok-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-outline-variant bg-surface-container-low p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-primary" />
            <h2 id="byok-title" className="text-base font-bold text-on-surface">
              AI Provider & BYOK Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-lg p-1.5 text-on-surface-variant transition hover:bg-surface-container-high hover:text-on-surface"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mb-4 text-xs leading-relaxed text-on-surface-variant">
          Learnloop automatically routes across Gemini, Groq, and OpenAI on the backend. Optionally enter your own API key below for instant zero-quota fallback.
        </p>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label
              htmlFor="byok-provider"
              className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-on-surface-variant"
            >
              Preferred Provider
            </label>
            <select
              id="byok-provider"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              className="w-full rounded-xl border border-outline-variant bg-surface-container px-3 py-2.5 text-sm text-on-surface"
            >
              <option value="gemini">Google Gemini (gemini-3.5-flash-lite)</option>
              <option value="groq">Groq (llama-3.3-70b-versatile)</option>
              <option value="openai">OpenAI (gpt-4o-mini)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="byok-key"
              className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-on-surface-variant"
            >
              Optional Custom API Key
            </label>
            <input
              id="byok-key"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Leave blank to use server key..."
              className="w-full rounded-xl border border-outline-variant bg-surface-container px-3 py-2.5 font-mono text-sm text-on-surface placeholder:text-on-surface-variant"
            />
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-tertiary/30 bg-tertiary-container p-3 text-xs text-tertiary">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Your key stays strictly in browser localStorage and is never stored in our database.</span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setApiKey("");
                saveByokSettings("", provider);
                onClose();
              }}
              className="rounded-xl border border-outline-variant px-3.5 py-2 text-xs font-medium text-on-surface transition hover:bg-surface-container-high"
            >
              Clear Key
            </button>
            <button
              type="submit"
              className="rounded-xl bg-primary-container px-4 py-2 text-xs font-semibold text-on-primary transition hover:opacity-90"
            >
              {savedNotice ? "Saved!" : "Save Settings"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
