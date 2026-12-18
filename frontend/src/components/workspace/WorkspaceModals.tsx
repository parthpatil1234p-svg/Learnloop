"use client";

import dynamic from "next/dynamic";

const AuthModal = dynamic(
  () => import("@/components/workspace/AuthModal").then((m) => m.AuthModal),
  { ssr: false }
);
const SettingsModal = dynamic(
  () => import("@/components/workspace/SettingsModal").then((m) => m.SettingsModal),
  { ssr: false }
);

interface WorkspaceModalsProps {
  settingsOpen: boolean;
  onCloseSettings: () => void;
  authOpen: boolean;
  onCloseAuth: () => void;
  onAuthSuccess: () => void;
  guestNotebookCount?: number;
}

/**
 * Lazy-loaded Settings and Auth dialogs shared by workbench routes.
 */
export function WorkspaceModals({
  settingsOpen,
  onCloseSettings,
  authOpen,
  onCloseAuth,
  onAuthSuccess,
  guestNotebookCount,
}: WorkspaceModalsProps) {
  return (
    <>
      {settingsOpen && <SettingsModal open={settingsOpen} onClose={onCloseSettings} />}
      {authOpen && (
        <AuthModal
          open={authOpen}
          guestNotebookCount={guestNotebookCount}
          onClose={onCloseAuth}
          onAuthSuccess={onAuthSuccess}
        />
      )}
    </>
  );
}
