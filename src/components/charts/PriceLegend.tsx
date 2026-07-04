"use client";

import { Check, Target } from "lucide-react";
import type { ChartValueMode } from "@/components/charts/PriceHistoryChart";
import type { SeriesQuote } from "@/lib/chart-analytics";
import { formatNumber, formatPercent } from "@/lib/format";
import { COMPETITORS, getCompetitorColor } from "@/lib/mock-data";

function QuoteText({ quote }: { quote?: SeriesQuote }) {
  if (!quote) return null;
  return (
    <span className="flex items-baseline gap-1 tabular-nums">
      <span className="text-[11.5px] font-semibold">{formatNumber(quote.price)}</span>
      {quote.changePct !== 0 && (
        <span className={`text-[10.5px] ${quote.changePct > 0 ? "text-good" : "text-critical"}`}>
          {formatPercent(quote.changePct, 1)}
        </span>
      )}
    </span>
  );
}

function BaselineDot({
  id,
  baselineKey,
  onSetBaseline,
}: {
  id: string;
  baselineKey: string | null;
  onSetBaseline: (key: string | null) => void;
}) {
  const active = baselineKey === id;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onSetBaseline(active ? null : id);
      }}
      title={active ? "Убрать точку отсчёта" : "Сделать точкой отсчёта (0%) — как в бирже: остальные покажут % относительно неё"}
      className={`flex h-4 w-4 items-center justify-center rounded-full transition-colors ${
        active ? "bg-accent-600 text-on-accent" : "text-ink-muted hover:bg-sunken hover:text-ink"
      }`}
    >
      <Target size={11} />
    </button>
  );
}

export function PriceLegend({
  trackedCompetitorIds,
  visibleCompetitorIds,
  onToggleCompetitor,
  showMin,
  onToggleMin,
  hasPromo,
  mode = "absolute",
  baselineKey = null,
  onSetBaseline,
  quotes,
}: {
  trackedCompetitorIds: string[];
  visibleCompetitorIds: string[];
  onToggleCompetitor: (id: string) => void;
  showMin: boolean;
  onToggleMin: () => void;
  hasPromo: boolean;
  /** Baseline picking (StockCharts-style "compare relative to this series") only makes sense in % mode. */
  mode?: ChartValueMode;
  baselineKey?: string | null;
  onSetBaseline?: (key: string | null) => void;
  /** Текущие цены и Δ% за видимое окно — ключи: our, min, id конкурента. */
  quotes?: Record<string, SeriesQuote>;
}) {
  const competitors = COMPETITORS.filter((c) => trackedCompetitorIds.includes(c.id));
  const canPickBaseline = mode === "percent" && !!onSetBaseline;

  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-hairline pt-3.5">
      <div className="flex items-center gap-1">
        {canPickBaseline && <BaselineDot id="our" baselineKey={baselineKey} onSetBaseline={onSetBaseline!} />}
        <span
          className={`flex items-center gap-2 rounded-full bg-accent-50 px-2.5 py-1 text-[12px] font-semibold text-accent-700 ${
            baselineKey === "our" ? "ring-1 ring-accent-600" : ""
          }`}
        >
          <span className="flex items-center gap-1.5">
            <span className="h-[3px] w-3.5 rounded-full bg-accent-600" />
            Sulpak (мы)
          </span>
          <QuoteText quote={quotes?.our} />
        </span>
      </div>

      <div className="flex items-center gap-1">
        {canPickBaseline && <BaselineDot id="min" baselineKey={baselineKey} onSetBaseline={onSetBaseline!} />}
        <button
          type="button"
          onClick={onToggleMin}
          className={`flex items-center gap-2 rounded-full border px-2.5 py-1 text-[12px] font-medium transition-colors ${
            showMin
              ? "border-hairline-strong bg-sunken text-ink-secondary"
              : "border-hairline text-ink-muted hover:bg-sunken"
          } ${baselineKey === "min" ? "ring-1 ring-accent-600" : ""}`}
        >
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block h-0 w-3.5 rounded-full"
              style={{ borderTop: "2px dashed var(--series-min)" }}
            />
            Мин. цена рынка
          </span>
          {showMin && <QuoteText quote={quotes?.min} />}
        </button>
      </div>

      {competitors.map((c) => {
        const visible = visibleCompetitorIds.includes(c.id);
        return (
          <div key={c.id} className="flex items-center gap-1">
            {canPickBaseline && visible && (
              <BaselineDot id={c.id} baselineKey={baselineKey} onSetBaseline={onSetBaseline!} />
            )}
            <button
              type="button"
              onClick={() => onToggleCompetitor(c.id)}
              className={`flex items-center gap-2 rounded-full border px-2.5 py-1 text-[12px] font-medium transition-colors ${
                visible
                  ? "border-hairline-strong bg-sunken text-ink"
                  : "border-hairline text-ink-muted hover:bg-sunken"
              } ${baselineKey === c.id ? "ring-1 ring-accent-600" : ""}`}
            >
              <span className="flex items-center gap-1.5">
                <span
                  className="h-[2px] w-3.5 rounded-full"
                  style={{ background: visible ? getCompetitorColor(c.id) : "var(--chart-muted)" }}
                />
                {c.name}
              </span>
              {visible && <QuoteText quote={quotes?.[c.id]} />}
              {visible && <Check size={11} className="text-ink-muted" />}
            </button>
          </div>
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
