"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Eye, EyeOff, KeyRound, X } from "lucide-react";
import { useDialogDismiss } from "@/hooks/useDialogDismiss";
import { getByokSettings, saveByokSettings } from "@/lib/api";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const [provider, setProvider] = useState("gemini");
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const handleBackdropClick = useDialogDismiss(open, onClose);

  useEffect(() => {
    if (open) {
      const current = getByokSettings();
      setProvider(current.provider);
      setApiKey(current.apiKey);
      setShowKey(false);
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
      onClick={handleBackdropClick}
      className="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="byok-title"
    >
      <div className="w-full max-w-md rounded-[8px] border border-outline-variant bg-surface-container p-6">
        <div className="mb-4 flex items-center justify-between border-b border-outline-variant pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-primary" strokeWidth={1.5} />
            <h2 id="byok-title" className="font-serif text-xl font-semibold text-on-surface">
              AI Provider & BYOK Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] text-on-surface-variant transition hover:bg-surface-container-high hover:text-on-surface"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        <p className="mb-4 text-sm leading-relaxed text-on-surface-variant">
          Learnloop automatically routes across Gemini, Groq, and OpenAI on the backend. Optionally enter your own API key below for instant fallback.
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
              className="w-full rounded-[6px] border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-sm text-on-surface"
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
            <div className="relative">
              <input
                id="byok-key"
                type={showKey ? "text" : "password"}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Leave blank to use server key..."
                className="min-h-11 w-full rounded-[6px] border border-outline-variant bg-surface-container-lowest py-2.5 pl-3 pr-11 font-mono text-sm text-on-surface placeholder:text-on-surface-variant"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                aria-label={showKey ? "Hide API key" : "Show API key"}
                className="absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-[6px] text-on-surface-variant transition hover:bg-surface-container-high hover:text-on-surface"
              >
                {showKey ? (
                  <EyeOff className="h-4 w-4" strokeWidth={1.5} />
                ) : (
                  <Eye className="h-4 w-4" strokeWidth={1.5} />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-[6px] border border-tertiary/35 bg-tertiary-container p-3 text-xs text-tertiary">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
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
              className="rounded-[6px] border border-outline-variant bg-surface-container-low px-3.5 py-2 text-xs font-medium text-on-surface transition hover:bg-surface-container-high"
            >
              Clear Key
            </button>
            <button
              type="submit"
              className="rounded-[6px] border border-primary bg-primary-container px-4 py-2 text-xs font-medium text-on-primary transition hover:opacity-90"
            >
              {savedNotice ? "Saved!" : "Save Settings"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
