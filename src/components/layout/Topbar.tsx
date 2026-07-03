"use client";

import { Bell, Check, ChevronDown, Search, Store } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useNotificationsDrawer } from "@/components/notifications/NotificationsDrawerContext";
import { formatRelativeTime } from "@/lib/format";
import { CITIES, MARKETPLACES, NOTIFICATIONS, PRODUCTS } from "@/lib/mock-data";
import { NotificationSeverity } from "@/lib/types";

const severityDot: Record<NotificationSeverity, string> = {
  good: "bg-good",
  warning: "bg-warning",
  serious: "bg-serious",
  critical: "bg-critical",
};

function Backdrop({ onClose }: { onClose: () => void }) {
  return <div className="fixed inset-0 z-30" onClick={onClose} />;
}

function CitySelector() {
  const [open, setOpen] = useState(false);
  const [city, setCity] = useState(CITIES[0]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 rounded-md border border-hairline px-2.5 py-1.5 text-[12.5px] font-medium text-ink-secondary transition-colors hover:bg-sunken hover:text-ink"
      >
        {city.name}
        <ChevronDown size={13} className="text-ink-muted" />
      </button>
      {open && (
        <>
          <Backdrop onClose={() => setOpen(false)} />
          <div className="absolute right-0 z-40 mt-1.5 w-44 rounded-md border border-hairline bg-overlay py-1 shadow-[var(--shadow-md)]">
            {CITIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setCity(c);
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between px-3 py-1.5 text-left text-[12.5px] text-ink-secondary hover:bg-sunken hover:text-ink"
              >
                {c.name}
                {c.id === city.id && <Check size={13} className="text-accent-600" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function MarketplaceSelector() {
  const [open, setOpen] = useState(false);
  const active = MARKETPLACES[0];

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 rounded-md border border-hairline px-2.5 py-1.5 text-[12.5px] font-medium text-ink-secondary transition-colors hover:bg-sunken hover:text-ink"
      >
        <Store size={13} className="text-ink-muted" />
        {active.name}
        <ChevronDown size={13} className="text-ink-muted" />
      </button>
      {open && (
        <>
          <Backdrop onClose={() => setOpen(false)} />
          <div className="absolute right-0 z-40 mt-1.5 w-52 rounded-md border border-hairline bg-overlay py-1 shadow-[var(--shadow-md)]">
            {MARKETPLACES.map((m) => (
              <div
                key={m.id}
                className={`flex items-center justify-between px-3 py-1.5 text-[12.5px] ${
                  m.enabled ? "text-ink-secondary" : "cursor-not-allowed text-ink-muted"
                }`}
              >
                {m.name}
                {m.enabled ? (
                  <Check size={13} className="text-accent-600" />
                ) : (
                  <span className="rounded-sm bg-sunken px-1.5 py-0.5 text-[10px] uppercase tracking-wide">
                    скоро
                  </span>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const { openDrawer } = useNotificationsDrawer();
  const unread = NOTIFICATIONS.filter((n) => !n.read).length;
  const recent = NOTIFICATIONS.slice(0, 6);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Уведомления"
        className="relative flex h-8 w-8 items-center justify-center rounded-md border border-hairline text-ink-secondary transition-colors hover:bg-sunken hover:text-ink"
      >
        <Bell size={16} />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-600 px-1 text-[10px] font-semibold text-on-accent tabular-nums">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <>
          <Backdrop onClose={() => setOpen(false)} />
          <div className="absolute right-0 z-40 mt-1.5 w-96 overflow-hidden rounded-lg border border-hairline bg-overlay shadow-[var(--shadow-md)]">
            <div className="flex items-center justify-between border-b border-hairline px-3.5 py-2.5">
              <span className="text-[13px] font-semibold text-ink">Уведомления</span>
              <span className="text-[11.5px] text-ink-muted">{unread} новых</span>
            </div>
            <div className="max-h-96 overflow-y-auto">
              {recent.map((n) => (
                <div key={n.id} className="flex gap-2.5 border-b border-hairline px-3.5 py-2.5 last:border-b-0">
                  <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${severityDot[n.severity]}`} />
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-medium text-ink">{n.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-[12px] text-ink-secondary">{n.detail}</p>
                    <p className="mt-1 text-[11px] text-ink-muted">{formatRelativeTime(n.timestamp)}</p>
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                openDrawer();
              }}
              className="block w-full border-t border-hairline px-3.5 py-2.5 text-center text-[12.5px] font-medium text-accent-700 hover:bg-accent-50"
            >
              Все уведомления
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function GlobalSearch() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const results = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.trim().toLowerCase();
    return PRODUCTS.filter(
      (p) => p.name.toLowerCase().includes(q) || p.article1c.toLowerCase().includes(q) || p.sku.includes(q)
    ).slice(0, 6);
  }, [query]);

  return (
    <div className="relative w-80">
      <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted" />
      <input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder="Поиск по товару, артикулу, SKU…"
        className="w-full rounded-md border border-hairline bg-sunken py-1.5 pl-8 pr-3 text-[12.5px] text-ink placeholder:text-ink-muted focus:border-accent-400 focus:bg-card focus:outline-none"
      />
      {open && results.length > 0 && (
        <>
          <Backdrop onClose={() => setOpen(false)} />
          <div className="absolute left-0 right-0 z-40 mt-1.5 overflow-hidden rounded-md border border-hairline bg-overlay py-1 shadow-[var(--shadow-md)]">
            {results.map((p) => (
              <Link
                key={p.id}
                href={`/product/${p.id}`}
                onClick={() => setOpen(false)}
                className="flex flex-col gap-0.5 px-3 py-2 hover:bg-sunken"
              >
                <span className="text-[12.5px] font-medium text-ink">{p.name}</span>
                <span className="text-[11px] text-ink-muted">
                  Артикул {p.article1c} · SKU {p.sku}
                </span>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function Topbar() {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-hairline bg-card px-6">
      <GlobalSearch />
      <div className="flex items-center gap-2">
        <CitySelector />
        <MarketplaceSelector />
        <div className="mx-1 h-5 w-px bg-hairline" />
        <NotificationsBell />
        <ThemeToggle />
        <div className="mx-1 h-5 w-px bg-hairline" />
        <div className="flex items-center gap-2 pl-0.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-100 text-[11px] font-semibold text-accent-700">
            АК
          </div>
          <div className="leading-tight">
            <p className="text-[12.5px] font-medium text-ink">Айгерим К.</p>
            <p className="text-[11px] text-ink-muted">Аналитик цен</p>
          </div>
        </div>
      </div>
    </header>
  );
}
