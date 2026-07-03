"use client";

import { useNotificationsDrawer } from "./NotificationsDrawerContext";

export function OpenNotificationsButton({ className, children }: { className?: string; children: React.ReactNode }) {
  const { openDrawer } = useNotificationsDrawer();
  return (
    <button type="button" onClick={openDrawer} className={className}>
      {children}
    </button>
  );
}
