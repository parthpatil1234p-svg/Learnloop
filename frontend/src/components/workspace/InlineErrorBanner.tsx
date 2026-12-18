import { XCircle } from "lucide-react";

interface InlineErrorBannerProps {
  message?: string | null;
}

/**
 * Displays a calm archival error notice inline inside study panels.
 */
export function InlineErrorBanner({ message }: InlineErrorBannerProps) {
  if (!message) return null;

  return (
    <p
      role="alert"
      className="flex items-start gap-2 rounded-[8px] border border-[var(--ll-error-border)] bg-[var(--ll-error-bg)] p-3 text-[13px] text-error"
    >
      <XCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
      <span>{message}</span>
    </p>
  );
}
