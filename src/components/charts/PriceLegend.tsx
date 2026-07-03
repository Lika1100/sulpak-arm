"use client";

import { Check } from "lucide-react";
import { COMPETITORS } from "@/lib/mock-data";

const SERIES_VAR: Record<string, string> = {
  technodom: "var(--series-1)",
  mechta: "var(--series-2)",
  alser: "var(--series-3)",
  evrika: "var(--series-4)",
  dns: "var(--series-5)",
  halykmarket: "var(--series-6)",
};

export function PriceLegend({
  trackedCompetitorIds,
  visibleCompetitorIds,
  onToggleCompetitor,
  showMin,
  onToggleMin,
  hasPromo,
}: {
  trackedCompetitorIds: string[];
  visibleCompetitorIds: string[];
  onToggleCompetitor: (id: string) => void;
  showMin: boolean;
  onToggleMin: () => void;
  hasPromo: boolean;
}) {
  const competitors = COMPETITORS.filter((c) => trackedCompetitorIds.includes(c.id));

  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-hairline pt-3.5">
      <span className="flex items-center gap-1.5 rounded-full bg-accent-50 px-2.5 py-1 text-[12px] font-semibold text-accent-700">
        <span className="h-[3px] w-3.5 rounded-full bg-accent-600" />
        Sulpak (мы)
      </span>

      <button
        type="button"
        onClick={onToggleMin}
        className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium transition-colors ${
          showMin
            ? "border-hairline-strong bg-sunken text-ink-secondary"
            : "border-hairline text-ink-muted hover:bg-sunken"
        }`}
      >
        <span
          className="inline-block h-0 w-3.5 rounded-full"
          style={{ borderTop: "2px dashed var(--series-min)" }}
        />
        Мин. цена рынка
      </button>

      {competitors.map((c) => {
        const visible = visibleCompetitorIds.includes(c.id);
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => onToggleCompetitor(c.id)}
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium transition-colors ${
              visible
                ? "border-hairline-strong bg-sunken text-ink"
                : "border-hairline text-ink-muted hover:bg-sunken"
            }`}
          >
            <span
              className="h-[2px] w-3.5 rounded-full"
              style={{ background: visible ? SERIES_VAR[c.id] : "var(--chart-muted)" }}
            />
            {c.name}
            {visible && <Check size={11} className="text-ink-muted" />}
          </button>
        );
      })}

      {hasPromo && (
        <span className="ml-auto flex items-center gap-1.5 text-[11.5px] text-ink-muted">
          <span className="h-2 w-2 rounded-full border-2 border-accent-600 bg-card" />
          Точка на графике — акционная цена
        </span>
      )}
    </div>
  );
}
