"use client";

import { X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChartIndicatorsMenu, type ChartIndicators } from "@/components/charts/ChartIndicatorsMenu";
import { ChartZoomToolbar } from "@/components/charts/ChartZoomToolbar";
import { PeriodSelector, type PeriodPreset } from "@/components/charts/PeriodSelector";
import { PriceHistoryChart, type ChartValueMode } from "@/components/charts/PriceHistoryChart";
import { PriceLegend } from "@/components/charts/PriceLegend";
import { PricePeriodSummary } from "@/components/charts/PricePeriodSummary";
import { computeQuotes, type ChartEvent } from "@/lib/chart-analytics";
import { type BrushRange, fullBrushRange } from "@/lib/chart-zoom";
import { formatDateWithYear } from "@/lib/format";
import type { PricePoint } from "@/lib/types";

export function ChartFullscreenModal({
  points,
  dailyPoints,
  trackedCompetitorIds,
  visibleCompetitorIds,
  onToggleCompetitor,
  showMin,
  onToggleMin,
  hasPromo,
  initialMode,
  indicators,
  onIndicatorsChange,
  events,
  rrp,
  period,
  onPeriodChange,
  customRange,
  onCustomRangeChange,
  onClose,
}: {
  /** Точки в текущем таймфрейме (Д/Н/М) — то, что рисует график. */
  points: PricePoint[];
  /** Всегда дневные точки того же периода — для сводки (волатильность и дни считаются по дням). */
  dailyPoints: PricePoint[];
  trackedCompetitorIds: string[];
  visibleCompetitorIds: string[];
  onToggleCompetitor: (id: string) => void;
  showMin: boolean;
  onToggleMin: () => void;
  hasPromo: boolean;
  initialMode: ChartValueMode;
  indicators: ChartIndicators;
  onIndicatorsChange: (indicators: ChartIndicators) => void;
  events: ChartEvent[];
  rrp?: number;
  /** Диапазон живёт в родителе — здесь его можно менять, не выходя из полноэкранного режима. */
  period: PeriodPreset;
  onPeriodChange: (preset: PeriodPreset) => void;
  customRange: { from: string; to: string };
  onCustomRangeChange: (range: { from: string; to: string }) => void;
  onClose: () => void;
}) {
  const total = points.length;
  const [mode, setMode] = useState(initialMode);
  const [range, setRange] = useState<BrushRange>(() => fullBrushRange(total));
  const [baselineKey, setBaselineKey] = useState<string | null>(null);

  // The chart fills whatever vertical space is left after the header, toolbar,
  // summary and legend — no scrolling inside the fullscreen view. We measure the
  // flex-allotted space rather than teach PriceHistoryChart to size itself, since
  // Recharts' ResponsiveContainer already needs a concrete pixel height anyway.
  const chartAreaRef = useRef<HTMLDivElement>(null);
  const [chartHeight, setChartHeight] = useState(480);
  useEffect(() => {
    const el = chartAreaRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const h = entries[0]?.contentRect.height;
      if (h && h > 0) setChartHeight(h);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Смена таймфрейма меняет число точек — зум-окно сбрасывается на полный диапазон.
  const [prevTotal, setPrevTotal] = useState(total);
  if (total !== prevTotal) {
    setPrevTotal(total);
    setRange(fullBrushRange(total));
  }

  useEffect(() => {
    document.body.style.overflow = "hidden";
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const quotes = useMemo(
    () => computeQuotes(points, visibleCompetitorIds, range),
    [points, visibleCompetitorIds, range]
  );

  const rangeLabel = `${formatDateWithYear(points[range.startIndex]?.date ?? points[0].date)} – ${formatDateWithYear(
    points[range.endIndex]?.date ?? points[total - 1].date
  )}`;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-card">
      <div className="flex items-center justify-between border-b border-hairline px-6 py-3.5">
        <div className="flex items-center gap-3">
          <h2 className="text-[14px] font-semibold text-ink">Динамика цены</h2>
          <PeriodSelector
            value={period}
            onChange={onPeriodChange}
            customRange={customRange}
            onCustomRangeChange={onCustomRangeChange}
          />
          <div className="flex items-center gap-1 rounded-md bg-sunken p-0.5">
            <button
              type="button"
              onClick={() => setMode("absolute")}
              className={`rounded px-2.5 py-1 text-[12px] font-medium transition-colors ${
                mode === "absolute" ? "bg-card text-ink shadow-[var(--shadow-sm)]" : "text-ink-secondary hover:text-ink"
              }`}
            >
              ₸
            </button>
            <button
              type="button"
              onClick={() => setMode("percent")}
              className={`rounded px-2.5 py-1 text-[12px] font-medium transition-colors ${
                mode === "percent" ? "bg-card text-ink shadow-[var(--shadow-sm)]" : "text-ink-secondary hover:text-ink"
              }`}
            >
              %
            </button>
          </div>
          <ChartIndicatorsMenu value={indicators} onChange={onIndicatorsChange} />
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть"
          className="flex h-8 w-8 items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-sunken hover:text-ink"
        >
          <X size={16} />
        </button>
      </div>

      <div className="border-b border-hairline px-6 py-2.5">
        <ChartZoomToolbar range={range} total={total} onChange={setRange} rangeLabel={rangeLabel} />
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden px-6 pb-4 pt-4">
        <div className="shrink-0">
          <PricePeriodSummary points={dailyPoints} />
        </div>
        <div ref={chartAreaRef} className="min-h-0 flex-1">
          <PriceHistoryChart
            points={points}
            visibleCompetitorIds={visibleCompetitorIds}
            showMin={showMin}
            mode={mode}
            height={chartHeight}
            brushRange={range}
            onBrushChange={setRange}
            baselineKey={baselineKey}
            indicators={indicators}
            rrp={rrp}
            events={events}
            syncId="sulpak-price-fs"
          />
        </div>
        <div className="shrink-0">
          <PriceLegend
            trackedCompetitorIds={trackedCompetitorIds}
            visibleCompetitorIds={visibleCompetitorIds}
            onToggleCompetitor={onToggleCompetitor}
            showMin={showMin}
            onToggleMin={onToggleMin}
            hasPromo={hasPromo}
            mode={mode}
            baselineKey={baselineKey}
            onSetBaseline={setBaselineKey}
            quotes={quotes}
          />
        </div>
      </div>
    </div>
  );
}
