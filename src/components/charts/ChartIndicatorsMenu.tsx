"use client";

import { Check, SlidersHorizontal } from "lucide-react";
import { useState } from "react";

// Настройки-индикаторы графика — набор в духе TradingView, но словами домена:
// коридор рынка вместо «канала», РРЦ вместо «уровня», события конкурентов вместо «новостей».
export type ChartIndicators = {
  band: boolean;
  ma7: boolean;
  ma30: boolean;
  rrp: boolean;
  events: boolean;
};

export const DEFAULT_INDICATORS: ChartIndicators = {
  band: true,
  ma7: false,
  ma30: false,
  rrp: true,
  events: true,
};

const ITEMS: Array<{ key: keyof ChartIndicators; label: string; hint: string }> = [
  { key: "band", label: "Коридор рынка", hint: "диапазон min–max всех продавцов" },
  { key: "ma7", label: "MA 7", hint: "скользящая средняя нашей цены, 7 дней" },
  { key: "ma30", label: "MA 30", hint: "скользящая средняя нашей цены, 30 дней" },
  { key: "rrp", label: "Линия РРЦ", hint: "рекомендованная розничная цена" },
  { key: "events", label: "События", hint: "демпинг, наличие, старт акций" },
];

export function ChartIndicatorsMenu({
  value,
  onChange,
}: {
  value: ChartIndicators;
  onChange: (next: ChartIndicators) => void;
}) {
  const [open, setOpen] = useState(false);
  const activeCount = ITEMS.filter((i) => value[i.key]).length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="Индикаторы графика"
        className={`flex h-7 items-center gap-1.5 rounded-md border px-2 text-[12px] font-medium transition-colors ${
          open ? "border-hairline-strong bg-sunken text-ink" : "border-hairline text-ink-secondary hover:bg-sunken hover:text-ink"
        }`}
      >
        <SlidersHorizontal size={13} />
        Индикаторы
        {activeCount > 0 && <span className="tabular-nums text-[10.5px] text-ink-muted">{activeCount}</span>}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-40 mt-1.5 w-72 overflow-hidden rounded-md border border-hairline bg-overlay py-1 shadow-[var(--shadow-md)]">
            {ITEMS.map((item) => {
              const active = value[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onChange({ ...value, [item.key]: !active })}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-sunken"
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      active ? "border-accent-600 bg-accent-600 text-on-accent" : "border-hairline-strong"
                    }`}
                  >
                    {active && <Check size={11} />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[12.5px] font-medium text-ink">{item.label}</span>
                    <span className="block truncate text-[11px] text-ink-muted">{item.hint}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
