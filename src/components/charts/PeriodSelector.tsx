"use client";

import { useState } from "react";

export type PeriodPreset = "7d" | "30d" | "90d" | "365d" | "custom";

const PRESETS: { id: PeriodPreset; label: string }[] = [
  { id: "7d", label: "Неделя" },
  { id: "30d", label: "Месяц" },
  { id: "90d", label: "Квартал" },
  { id: "365d", label: "Год" },
  { id: "custom", label: "Свой период" },
];

export function PeriodSelector({
  value,
  onChange,
  customRange,
  onCustomRangeChange,
}: {
  value: PeriodPreset;
  onChange: (preset: PeriodPreset) => void;
  customRange: { from: string; to: string };
  onCustomRangeChange: (range: { from: string; to: string }) => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);

  return (
    <div className="relative flex items-center gap-1 rounded-md bg-sunken p-0.5">
      {PRESETS.map((preset) => (
        <button
          key={preset.id}
          type="button"
          onClick={() => {
            onChange(preset.id);
            if (preset.id === "custom") setPickerOpen(true);
          }}
          className={`rounded px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
            value === preset.id ? "bg-card text-ink shadow-[var(--shadow-sm)]" : "text-ink-secondary hover:text-ink"
          }`}
        >
          {preset.label}
        </button>
      ))}

      {pickerOpen && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setPickerOpen(false)} />
          <div className="absolute right-0 top-full z-40 mt-1.5 flex items-center gap-2 rounded-md border border-hairline bg-overlay p-3 shadow-[var(--shadow-md)]">
            <input
              type="date"
              value={customRange.from}
              onChange={(e) => onCustomRangeChange({ ...customRange, from: e.target.value })}
              className="rounded-md border border-hairline bg-card px-2 py-1 text-[12px] text-ink"
            />
            <span className="text-ink-muted">—</span>
            <input
              type="date"
              value={customRange.to}
              onChange={(e) => onCustomRangeChange({ ...customRange, to: e.target.value })}
              className="rounded-md border border-hairline bg-card px-2 py-1 text-[12px] text-ink"
            />
          </div>
        </>
      )}
    </div>
  );
}
