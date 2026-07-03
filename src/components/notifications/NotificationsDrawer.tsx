"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { formatDateTime } from "@/lib/format";
import { NOTIFICATIONS } from "@/lib/mock-data";
import type { NotificationSeverity } from "@/lib/types";
import { useNotificationsDrawer } from "./NotificationsDrawerContext";

const SEVERITY_DOT_CLASS: Record<NotificationSeverity, string> = {
  good: "bg-good",
  warning: "bg-warning",
  serious: "bg-serious",
  critical: "bg-critical",
};

export function NotificationsDrawer() {
  const { open, closeDrawer } = useNotificationsDrawer();
  const unread = NOTIFICATIONS.filter((n) => !n.read).length;

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/20 transition-opacity ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={closeDrawer}
      />
      <aside
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col border-l border-hairline bg-card shadow-[var(--shadow-md)] transition-transform ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
          <div>
            <h2 className="text-[14px] font-semibold text-ink">Все уведомления</h2>
            <p className="mt-0.5 text-[12px] text-ink-muted">{unread} непрочитанных</p>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Закрыть"
            className="flex h-7 w-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-sunken hover:text-ink"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {NOTIFICATIONS.map((n) => (
            <div key={n.id} className={`flex gap-2.5 border-b border-hairline px-5 py-3.5 ${n.read ? "" : "bg-accent-50/30"}`}>
              <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${SEVERITY_DOT_CLASS[n.severity]}`} />
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-medium leading-snug text-ink">{n.title}</p>
                <p className="mt-0.5 text-[12px] text-ink-secondary">{n.detail}</p>
                <div className="mt-1.5 flex items-center gap-3 text-[11px] text-ink-muted">
                  <span>{formatDateTime(n.timestamp)}</span>
                  {n.competitorId && (
                    <Link
                      href={`/competitor/${n.competitorId}`}
                      onClick={closeDrawer}
                      className="font-medium text-accent-700 hover:underline"
                    >
                      Конкурент
                    </Link>
                  )}
                  {n.productId && (
                    <Link
                      href={`/product/${n.productId}`}
                      onClick={closeDrawer}
                      className="font-medium text-accent-700 hover:underline"
                    >
                      Товар
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </aside>
    </>
  );
}
