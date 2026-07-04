"use client";

import { Check, ChevronDown, Store } from "lucide-react";
import { useState } from "react";
import type { Marketplace } from "@/lib/types";

export function MarketplaceFilter({
  marketplaces,
  selectedIds,
  onToggle,
}: {
  marketplaces: Marketplace[];
  selectedIds: string[];
  onToggle: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);

  const label =
    selectedIds.length === 0
      ? "Площадки"
      : selectedIds.length === 1
        ? marketplaces.find((m) => m.id === selectedIds[0])?.name
        : `Площадки (${selectedIds.length})`;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 rounded-md border border-hairline px-2.5 py-1.5 text-[12px] font-medium text-ink-secondary transition-colors hover:bg-sunken hover:text-ink"
      >
        <Store size={13} className="text-ink-muted" />
        {label}
        <ChevronDown size={13} className="text-ink-muted" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute left-0 z-40 mt-1.5 w-56 rounded-md border border-hairline bg-overlay py-1 shadow-[var(--shadow-md)]">
            <div className="max-h-64 overflow-y-auto">
              {marketplaces.map((m) => {
                const checked = selectedIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={!m.enabled}
                    onClick={() => onToggle(m.id)}
                    className={`flex w-full items-center justify-between px-3 py-1.5 text-left text-[12.5px] ${
                      m.enabled
                        ? "text-ink-secondary hover:bg-sunken hover:text-ink"
                        : "cursor-not-allowed text-ink-muted"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className={`flex h-3.5 w-3.5 items-center justify-center rounded-sm border ${
                          checked ? "border-accent-600 bg-accent-600" : "border-hairline-strong"
                        }`}
                      >
                        {checked && <Check size={10} className="text-on-accent" />}
                      </span>
                      {m.name}
                    </span>
                    {!m.enabled && (
                      <span className="rounded-sm bg-sunken px-1.5 py-0.5 text-[10px] uppercase tracking-wide">
                        скоро
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
