"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff, KeyRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { useModalDialog } from "@/hooks/useDialogDismiss";
import { getByokSettings, saveByokSettings } from "@/lib/api";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

const PROVIDERS = [
  { id: "gemini", label: "Gemini" },
  { id: "groq", label: "Groq" },
  { id: "openai", label: "OpenAI" },
] as const;

const PROVIDER_MODELS: Record<string, string> = {
  gemini: "gemini-3.5-flash-lite",
  groq: "llama-3.3-70b-versatile",
  openai: "gpt-4o-mini",
};

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const [provider, setProvider] = useState("gemini");
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const { dialogRef, handleCancel, handleBackdropClick } = useModalDialog(open, onClose);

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
    setTimeout(() => onClose(), 450);
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      aria-labelledby="byok-title"
      className="m-0 mt-auto max-h-[90vh] w-full max-w-none overflow-y-auto rounded-t-[16px] border border-line bg-popover p-0 text-ink shadow-paper-3 sm:m-auto sm:w-[calc(100%-2rem)] sm:max-w-[520px] sm:rounded-[16px]"
    >
      <div className="p-6">
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-9 rounded-full bg-line-strong sm:hidden"
        />

        <div className="mb-5 flex items-start justify-between gap-3 border-b border-line pb-4">
          <div>
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-ink-2" strokeWidth={1.5} />
              <h2 id="byok-title" className="font-display text-[22px] font-medium leading-tight text-ink">
                Model & API Keys
              </h2>
            </div>
            <p className="mt-1 text-sm text-ink-muted">
              Learnloop routes across Gemini, Groq, and OpenAI automatically.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close settings"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </Button>
        </div>

        <form onSubmit={handleSave} className="space-y-5">
          <div>
            <span className="mb-2 block text-[13px] font-medium text-ink-2">
              Preferred provider
            </span>
            <SegmentedControl
              items={PROVIDERS}
              value={provider}
              onChange={setProvider}
              layoutId="byok-provider-segment"
              ariaLabel="Preferred model provider"
            />
            <p className="mt-1.5 font-mono text-xs text-ink-muted">
              Default: {PROVIDER_MODELS[provider] || provider}
            </p>
          </div>

          <div>
            <label
              htmlFor="byok-key"
              className="mb-2 block text-[13px] font-medium text-ink-2"
            >
              Optional custom API key
            </label>
            <div className="relative">
              <input
                id="byok-key"
                type={showKey ? "text" : "password"}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Leave blank to use server key"
                className="h-10 w-full rounded-[8px] border border-line bg-card py-2 pl-3 pr-10 font-mono text-sm text-ink placeholder:text-ink-muted transition-colors hover:border-line-hover focus:border-[var(--ll-focus)] focus:outline-none focus-visible:outline-none focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--ll-focus)_18%,transparent)]"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setShowKey((prev) => !prev)}
                aria-label={showKey ? "Hide API key" : "Show API key"}
                className="absolute right-1 top-1/2 -translate-y-1/2"
              >
                {showKey ? (
                  <EyeOff className="h-4 w-4" strokeWidth={1.5} />
                ) : (
                  <Eye className="h-4 w-4" strokeWidth={1.5} />
                )}
              </Button>
            </div>
            <p className="mt-1.5 font-mono text-xs text-ink-muted">
              Stored on this device only.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => {
                setApiKey("");
                saveByokSettings("", provider);
                onClose();
              }}
            >
              Clear key
            </Button>
            <Button type="submit" variant="primary" size="md">
              {savedNotice ? "Saved" : "Save settings"}
            </Button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
