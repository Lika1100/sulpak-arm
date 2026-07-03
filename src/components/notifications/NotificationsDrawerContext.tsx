"use client";

import { createContext, useContext, useMemo, useState } from "react";

type NotificationsDrawerContextValue = {
  open: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
};

const NotificationsDrawerContext = createContext<NotificationsDrawerContextValue | null>(null);

export function NotificationsDrawerProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  const value = useMemo(
    () => ({ open, openDrawer: () => setOpen(true), closeDrawer: () => setOpen(false) }),
    [open]
  );

  return <NotificationsDrawerContext.Provider value={value}>{children}</NotificationsDrawerContext.Provider>;
}

export function useNotificationsDrawer() {
  const ctx = useContext(NotificationsDrawerContext);
  if (!ctx) throw new Error("useNotificationsDrawer must be used within NotificationsDrawerProvider");
  return ctx;
}
