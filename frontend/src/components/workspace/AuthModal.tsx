"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useModalDialog } from "@/hooks/useDialogDismiss";
import { AuthPanel } from "./AuthPanel";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthSuccess: () => void;
  guestNotebookCount?: number;
}

export function AuthModal({ open, onClose, onAuthSuccess, guestNotebookCount }: AuthModalProps) {
  const pathname = usePathname() || "/";
  const { dialogRef, handleCancel, handleBackdropClick } = useModalDialog(open, onClose);

  if (!open) return null;

  const fullPageHref = `/signin?next=${encodeURIComponent(pathname)}`;

  return (
    <dialog
      ref={dialogRef}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
      aria-labelledby="auth-modal-title"
      className="m-0 mt-auto max-h-[90vh] w-full max-w-none overflow-y-auto rounded-t-[16px] border border-line bg-popover p-0 text-ink shadow-paper-3 sm:m-auto sm:w-[calc(100%-2rem)] sm:max-w-[480px] sm:rounded-[16px]"
    >
      <div className="p-6">
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-9 rounded-full bg-line-strong sm:hidden"
        />

        <div className="mb-4 flex items-start justify-between gap-2 border-b border-line pb-4">
          <div className="min-w-0">
            <h2 id="auth-modal-title" className="truncate font-display text-[22px] font-medium text-ink">
              Sign in to Learnloop
            </h2>
            <p className="mt-0.5 text-sm text-ink-muted">
              Keep study notebooks synced across sessions.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Link
              href={fullPageHref}
              onClick={onClose}
              className="ll-touch-target inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-[6px] px-2 font-mono text-[11px] text-ink-2 transition-colors hover:bg-sunken hover:text-ink"
            >
              <span>Full page</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
            </Link>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label="Close sign in"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </Button>
          </div>
        </div>

        <AuthPanel
          compact
          nextPath={pathname}
          guestNotebookCount={guestNotebookCount}
          onSuccess={() => {
            onAuthSuccess();
            onClose();
          }}
        />
      </div>
    </dialog>
  );
}
