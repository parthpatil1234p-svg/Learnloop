"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, LogIn, X } from "lucide-react";
import { useModalDialog } from "@/hooks/useDialogDismiss";
import { AuthPanel } from "./AuthPanel";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthSuccess: () => void;
}

export function AuthModal({ open, onClose, onAuthSuccess }: AuthModalProps) {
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
      className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-[8px] border border-outline-variant bg-surface-container p-0 text-on-surface"
    >
      <div className="p-6">
        <div className="mb-4 flex items-center justify-between gap-2 border-b border-outline-variant pb-3">
          <div className="flex min-w-0 items-center gap-2">
            <LogIn className="h-4 w-4 shrink-0 text-primary" strokeWidth={1.5} />
            <h2 id="auth-modal-title" className="truncate font-serif text-lg font-semibold text-on-surface sm:text-xl">
              Sign in to Learnloop
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Link
              href={fullPageHref}
              onClick={onClose}
              className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-[6px] border border-outline-variant bg-surface-container-low px-2.5 font-mono text-[11px] text-on-surface-variant transition hover:bg-surface-container-high hover:text-on-surface"
            >
              <span>Full page</span>
              <ArrowUpRight className="h-3 w-3 shrink-0" strokeWidth={1.5} />
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sign in"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[6px] text-on-surface-variant transition hover:bg-surface-container-high hover:text-on-surface"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        <AuthPanel
          compact
          nextPath={pathname}
          onSuccess={() => {
            onAuthSuccess();
            onClose();
          }}
        />
      </div>
    </dialog>
  );
}
