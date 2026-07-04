"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Area,
  Brush,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TooltipContentProps } from "recharts";
import { ChartPanArea } from "@/components/charts/ChartPanArea";
import type { ChartIndicators } from "@/components/charts/ChartIndicatorsMenu";
import { promoRanges, sma, type ChartEvent, type ChartEventType } from "@/lib/chart-analytics";
import type { BrushRange } from "@/lib/chart-zoom";
import { formatAxisTick, formatNumber, formatPercent, formatTooltipDate } from "@/lib/format";
import { COMPETITORS, getCompetitorColor, rankOnDay } from "@/lib/mock-data";
import type { PricePoint } from "@/lib/types";

export type ChartValueMode = "absolute" | "percent";

const SERIES_VAR: Record<string, string> = {
  our: "var(--series-our)",
  min: "var(--series-min)",
};

// Fixed layout constants — the hover crosshair, the right-edge price labels and the
// event markers are HTML overlays, so the plot rectangle must be computable from
// the chart's own margins rather than measured out of recharts internals.
const MARGIN = { top: 8, right: 82, bottom: 8, left: 0 };
const XAXIS_HEIGHT = 26;
const BRUSH_HEIGHT = 22;

const EVENT_META: Record<ChartEventType, { color: string }> = {
  price_drop: { color: "var(--status-serious)" },
  price_hike: { color: "var(--status-good)" },
  out_of_stock: { color: "var(--chart-muted)" },
  back_in_stock: { color: "var(--status-good)" },
  promo_start: { color: "var(--accent-600)" },
};

function competitorName(id: string): string {
  return COMPETITORS.find((c) => c.id === id)?.name ?? id;
}

type ChartDatum = {
  date: string;
  our: number;
  min: number;
  promo?: number;
  band?: [number, number];
  ma7?: number;
  ma30?: number;
} & Record<string, number | string | [number, number] | undefined>;

const MA_KEYS = new Set(["ma7", "ma30"]);

function makeCustomTooltip(
  mode: ChartValueMode,
  showYear: boolean,
  eventsForDate: (date: string) => ChartEvent[],
  rankForDate: (date: string) => { rank: number; total: number } | null,
  deltaForRow: (date: string, key: string) => number | null,
  bandForDate: (date: string) => [number, number] | null
) {
  const formatValue = (v: number) => (mode === "percent" ? formatPercent(v, 1) : `${formatNumber(v)} ₸`);
  const formatDelta = (d: number) =>
    mode === "percent" ? `${d > 0 ? "+" : "−"}${Math.abs(d).toFixed(1)}` : `${d > 0 ? "+" : "−"}${formatNumber(Math.abs(d))}`;

  return function CustomTooltip({ active, payload, label }: TooltipContentProps) {
    if (!active || !payload || payload.length === 0) return null;

    const rows = payload
      .filter((p) => p.value != null && p.dataKey !== "promo" && p.dataKey !== "band" && !MA_KEYS.has(String(p.dataKey)))
      .sort((a, b) => Number(b.value) - Number(a.value));

    const maRows = payload.filter((p) => p.value != null && MA_KEYS.has(String(p.dataKey)));
    const promoEntry = payload.find((p) => p.dataKey === "promo" && p.value != null);
    const date = String(label);
    const events = eventsForDate(date);
    const rank = rankForDate(date);
    const band = bandForDate(date);

    return (
      <div className="min-w-[240px] rounded-md border border-hairline bg-overlay p-3 shadow-[var(--shadow-md)]">
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <p className="text-[11.5px] font-medium capitalize text-ink-secondary">{formatTooltipDate(date, showYear)}</p>
          {rank && (
            <p className="text-[11px] tabular-nums text-ink-muted">
              позиция <span className="font-semibold text-ink-secondary">{rank.rank}</span> из {rank.total}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          {rows.map((row) => {
            const key = String(row.dataKey);
            const isOur = key === "our";
            const isMin = key === "min";
            const name = isOur ? "Sulpak (мы)" : isMin ? "Мин. цена рынка" : competitorName(key);
            const delta = deltaForRow(date, key);
            return (
              <div key={key} className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-1.5 text-[12px] text-ink-secondary">
                  <span
                    className="inline-block h-[2px] w-3 rounded-full"
                    style={{
                      background: isMin ? "transparent" : (row.color as string),
                      borderTop: isMin ? `2px dashed ${row.color}` : undefined,
                    }}
                  />
                  {name}
                </span>
                <span className="flex items-baseline gap-1.5">
                  {delta != null && delta !== 0 && (
                    <span className="tabular-nums text-[10.5px] text-ink-muted">{formatDelta(delta)}</span>
                  )}
                  <span className={`tabular-nums text-[12.5px] ${isOur ? "font-semibold" : ""} text-ink`}>
                    {formatValue(Number(row.value))}
                  </span>
                </span>
              </div>
            );
          })}
          {promoEntry && (
            <div className="mt-1 flex items-center justify-between gap-4 border-t border-hairline pt-1.5">
              <span className="flex items-center gap-1.5 text-[12px] text-accent-700">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent-600" />
                Акционная цена
              </span>
              <span className="tabular-nums text-[12.5px] font-semibold text-accent-700">
                {formatValue(Number(promoEntry.value))}
              </span>
            </div>
          )}
          {(maRows.length > 0 || band) && (
            <div className="mt-1 flex flex-col gap-1 border-t border-hairline pt-1.5">
              {band && (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[11px] text-ink-muted">Коридор рынка</span>
                  <span className="tabular-nums text-[11.5px] text-ink-muted">
                    {formatValue(band[0])} – {formatValue(band[1])}
                  </span>
                </div>
              )}
              {maRows.map((row) => (
                <div key={String(row.dataKey)} className="flex items-center justify-between gap-4">
                  <span className="text-[11px] text-ink-muted">{row.dataKey === "ma7" ? "MA 7" : "MA 30"}</span>
                  <span className="tabular-nums text-[11.5px] text-ink-muted">{formatValue(Number(row.value))}</span>
                </div>
              ))}
            </div>
          )}
          {events.length > 0 && (
            <div className="mt-1 flex flex-col gap-1 border-t border-hairline pt-1.5">
              {events.slice(0, 4).map((e, i) => (
                <div key={i} className="flex items-center gap-1.5 text-[11px] text-ink-secondary">
                  <span
                    className="block h-2 w-2 shrink-0 rounded-full"
                    style={{ background: EVENT_META[e.type].color }}
                  />
                  {e.text}
                </div>
              ))}
              {events.length > 4 && <span className="text-[10.5px] text-ink-muted">ещё {events.length - 4}…</span>}
            </div>
          )}
        </div>
      </div>
    );
  };
}

// Renders only where a promo is active, and sits directly on the Sulpak line itself
// (a ring annotation, not a separate value/series) — the discounted price shows in the tooltip.
function PromoAnnotationDot(props: { cx?: number; cy?: number; payload?: ChartDatum }) {
  const { cx, cy, payload } = props;
  if (cx == null || cy == null || payload?.promo == null) return null;
  return <circle cx={cx} cy={cy} r={4} fill="var(--chart-surface)" stroke="var(--accent-600)" strokeWidth={2} />;
}

export function PriceHistoryChart({
  points,
  visibleCompetitorIds,
  showMin,
  mode = "absolute",
  height = 380,
  brushRange,
  onBrushChange,
  baselineKey = null,
  indicators,
  rrp,
  events = [],
  syncId,
}: {
  points: PricePoint[];
  visibleCompetitorIds: string[];
  showMin: boolean;
  mode?: ChartValueMode;
  height?: number;
  /** Pass to drive the brush from outside (e.g. zoom/pan buttons in a fullscreen view). */
  brushRange?: BrushRange;
  onBrushChange?: (range: BrushRange) => void;
  /** In % mode, rebase every series relative to this one instead of each's own start
      (StockCharts-style baseline comparison) — null falls back to the default per-series rebase. */
  baselineKey?: string | null;
  indicators: ChartIndicators;
  rrp?: number;
  events?: ChartEvent[];
  syncId?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [wrapWidth, setWrapWidth] = useState(0);
  // x/label snap to data points and come from recharts' own mousemove state; y is the
  // raw mouse position tracked on the wrapper (recharts v3 stopped exposing chartY).
  const [hover, setHover] = useState<{ x: number | null; label: string | null } | null>(null);
  const [hoverY, setHoverY] = useState<number | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => setWrapWidth(entries[0]?.contentRect.width ?? 0));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const yAxisWidth = mode === "percent" ? 52 : 64;
  const plot = {
    left: yAxisWidth,
    right: Math.max(yAxisWidth + 10, wrapWidth - MARGIN.right),
    top: MARGIN.top,
    bottom: height - XAXIS_HEIGHT - BRUSH_HEIGHT - MARGIN.bottom,
  };

  const showBand = indicators.band && mode === "absolute";
  const showRrp = indicators.rrp && mode === "absolute" && rrp != null;

  const absoluteData: ChartDatum[] = useMemo(
    () =>
      points.map((p) => {
        const row: ChartDatum = {
          date: p.date,
          our: p.ourPrice,
          min: p.minPrice,
          promo: p.promoPrice,
        };
        if (p.bandLow != null && p.bandHigh != null) row.band = [p.bandLow, p.bandHigh];
        for (const cid of visibleCompetitorIds) {
          row[cid] = p.competitors[cid] ?? undefined;
        }
        return row;
      }),
    [points, visibleCompetitorIds]
  );

  // % mode rebases each series to its own first available value in the scoped
  // range, so every line starts at 0% — mirrors how stock "performance" charts
  // let you compare rate-of-change across tickers on different price levels.
  const rebasedData: ChartDatum[] = useMemo(() => {
    if (mode === "absolute") return absoluteData;

    const seriesKeys = ["our", "min", ...visibleCompetitorIds];
    const bases: Record<string, number> = {};
    for (const key of seriesKeys) {
      const first = absoluteData.find((row) => typeof row[key] === "number");
      if (first) bases[key] = first[key] as number;
    }

    const rebasedRows = absoluteData.map((row) => {
      const rebased: ChartDatum = { date: row.date, our: row.our, min: row.min };
      for (const key of seriesKeys) {
        const value = row[key];
        const base = bases[key];
        rebased[key] = typeof value === "number" && base ? ((value - base) / base) * 100 : undefined;
      }
      if (typeof row.promo === "number" && bases.our) {
        rebased.promo = ((row.promo - bases.our) / bases.our) * 100;
      }
      return rebased;
    });

    // StockCharts-style baseline: subtract the chosen series' own (already-rebased)
    // performance from every other series at each date, so the baseline sits flat at
    // 0% and everything else reads as "ahead of / behind it", not "ahead of period start".
    if (!baselineKey || !seriesKeys.includes(baselineKey)) return rebasedRows;

    return rebasedRows.map((row) => {
      const baselineValue = row[baselineKey];
      if (typeof baselineValue !== "number") return row;
      const relative: ChartDatum = { ...row };
      for (const key of seriesKeys) {
        const value = row[key];
        relative[key] = typeof value === "number" ? value - baselineValue : undefined;
      }
      if (typeof row.promo === "number") {
        relative.promo = row.promo - baselineValue;
      }
      return relative;
    });
  }, [absoluteData, mode, visibleCompetitorIds, baselineKey]);

  // Moving averages are computed on the mode-transformed "our" series, so they stay
  // meaningful in % mode too (an MA of rebased values, like stock chart overlays).
  const data: ChartDatum[] = useMemo(() => {
    if (!indicators.ma7 && !indicators.ma30) return rebasedData;
    const ourValues = rebasedData.map((r) => (typeof r.our === "number" ? r.our : null));
    const ma7 = indicators.ma7 ? sma(ourValues, 7) : null;
    const ma30 = indicators.ma30 ? sma(ourValues, 30) : null;
    return rebasedData.map((row, i) => ({
      ...row,
      ma7: ma7?.[i],
      ma30: ma30?.[i],
    }));
  }, [rebasedData, indicators.ma7, indicators.ma30]);

  const startIndex = brushRange?.startIndex ?? 0;
  const endIndex = brushRange?.endIndex ?? data.length - 1;

  // TradingView-style auto-scale: the Y domain fits what the zoom window shows,
  // not the whole year — zooming in actually magnifies the price action.
  const yDomain = useMemo((): [number, number] => {
    let lo = Infinity;
    let hi = -Infinity;
    const push = (v: unknown) => {
      if (typeof v !== "number" || !Number.isFinite(v)) return;
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    };
    const keys = ["our", ...(showMin ? ["min"] : []), ...visibleCompetitorIds];
    for (let i = Math.max(0, startIndex); i <= Math.min(data.length - 1, endIndex); i++) {
      const row = data[i];
      for (const key of keys) push(row[key]);
      push(row.promo);
      if (showBand && row.band) {
        push(row.band[0]);
        push(row.band[1]);
      }
      push(row.ma7);
      push(row.ma30);
    }
    if (showRrp && rrp != null && rrp <= hi * 1.06) push(rrp);
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 1];
    const pad = Math.max((hi - lo) * 0.05, mode === "percent" ? 0.4 : 1);
    return [lo - pad, hi + pad];
  }, [data, startIndex, endIndex, visibleCompetitorIds, showMin, showBand, showRrp, rrp, mode]);

  const formatValue = useCallback(
    (v: number) => (mode === "percent" ? formatPercent(v, 1) : formatNumber(v)),
    [mode]
  );

  const valueToY = useCallback(
    (v: number) => plot.top + (1 - (v - yDomain[0]) / (yDomain[1] - yDomain[0])) * (plot.bottom - plot.top),
    [plot.top, plot.bottom, yDomain]
  );

  // Right-edge price labels (TradingView-style): the current value of every visible
  // series pinned to the axis edge, collision-resolved so labels never overlap.
  const edgeLabels = useMemo(() => {
    if (wrapWidth === 0) return [];
    const entries: Array<{ key: string; color: string; value: number; y: number; trueY: number; emphasized: boolean }> = [];
    const lastRow = data[Math.min(endIndex, data.length - 1)];
    if (!lastRow) return [];
    const candidates: Array<[string, string, boolean]> = [
      ["our", "var(--series-our)", true],
      ...(showMin ? ([["min", "var(--chart-muted)", false]] as Array<[string, string, boolean]>) : []),
      ...visibleCompetitorIds.map((cid): [string, string, boolean] => [cid, getCompetitorColor(cid), false]),
    ];
    for (const [key, color, emphasized] of candidates) {
      const v = lastRow[key];
      if (typeof v !== "number") continue; // продавец сейчас не в наличии — ярлыка нет
      const y = valueToY(v);
      entries.push({ key, color, value: v, y, trueY: y, emphasized });
    }
    entries.sort((a, b) => a.y - b.y);
    // Pills are a fixed 16px tall (see the h-4 class below) — the gap has to clear
    // that plus real breathing room, or consecutive pills read as one fused block.
    const MIN_GAP = 26;
    for (let i = 1; i < entries.length; i++) {
      if (entries[i].y - entries[i - 1].y < MIN_GAP) entries[i].y = entries[i - 1].y + MIN_GAP;
    }
    for (let i = entries.length - 1; i >= 0; i--) {
      const maxY = plot.bottom - 8 - (entries.length - 1 - i) * MIN_GAP;
      if (entries[i].y > maxY) entries[i].y = maxY;
    }
    return entries;
  }, [data, endIndex, visibleCompetitorIds, showMin, valueToY, wrapWidth, plot.bottom]);

  const promoAreas = useMemo(() => promoRanges(points), [points]);

  const dateIndex = useMemo(() => {
    const map = new Map<string, number>();
    data.forEach((row, i) => map.set(row.date, i));
    return map;
  }, [data]);

  const eventMap = useMemo(() => {
    const map = new Map<string, ChartEvent[]>();
    for (const e of events) {
      const list = map.get(e.date);
      if (list) list.push(e);
      else map.set(e.date, [e]);
    }
    return map;
  }, [events]);

  const rankMap = useMemo(() => {
    const map = new Map<string, { rank: number; total: number }>();
    for (const p of points) {
      const total = Object.values(p.competitors).filter((v) => v != null).length + 1;
      map.set(p.date, { rank: rankOnDay(p), total });
    }
    return map;
  }, [points]);

  // Event markers sit along the bottom of the plot as an annotation lane; when a
  // zoomed-out year has too many small moves, keep only the structural events.
  const visibleMarkers = useMemo(() => {
    if (!indicators.events) return [];
    const inRange = events.filter((e) => {
      const idx = dateIndex.get(e.date);
      return idx != null && idx >= startIndex && idx <= endIndex;
    });
    const filtered =
      inRange.length > 48 ? inRange.filter((e) => e.type !== "price_drop" && e.type !== "price_hike") : inRange;
    const span = Math.max(1, endIndex - startIndex);
    const byX = new Map<number, ChartEvent[]>();
    for (const e of filtered) {
      const idx = dateIndex.get(e.date)!;
      const x = plot.left + ((idx - startIndex) / span) * (plot.right - plot.left);
      const bucket = Math.round(x);
      const list = byX.get(bucket);
      if (list) list.push(e);
      else byX.set(bucket, [e]);
    }
    return Array.from(byX.entries()).map(([x, list]) => ({ x, events: list }));
  }, [events, indicators.events, dateIndex, startIndex, endIndex, plot.left, plot.right]);

  const tickInterval = Math.max(0, Math.floor(data.length / 7) - 1);
  // "3 июл" is ambiguous once the range spans a calendar year boundary (the "Год"
  // period always does) — disambiguate ticks and the tooltip with the year then.
  const spansMultipleYears =
    data.length > 1 && new Date(data[0].date).getFullYear() !== new Date(data[data.length - 1].date).getFullYear();

  const eventsForDate = useCallback((date: string) => eventMap.get(date) ?? [], [eventMap]);
  const rankForDate = useCallback((date: string) => rankMap.get(date) ?? null, [rankMap]);
  const bandForDate = useCallback(
    (date: string): [number, number] | null => {
      if (!showBand) return null;
      const idx = dateIndex.get(date);
      const row = idx != null ? data[idx] : undefined;
      return row?.band ?? null;
    },
    [showBand, dateIndex, data]
  );
  const deltaForRow = useCallback(
    (date: string, key: string) => {
      const idx = dateIndex.get(date);
      if (idx == null || idx === 0) return null;
      const cur = data[idx][key];
      const prev = data[idx - 1][key];
      if (typeof cur !== "number" || typeof prev !== "number") return null;
      return cur - prev;
    },
    [dateIndex, data]
  );

  const CustomTooltip = useMemo(
    () => makeCustomTooltip(mode, spansMultipleYears, eventsForDate, rankForDate, deltaForRow, bandForDate),
    [mode, spansMultipleYears, eventsForDate, rankForDate, deltaForRow, bandForDate]
  );

  // Smooth curve at every timeframe — a step line on daily data read as "broken"
  // next to the aggregated weekly view; one consistent line style reads as one system.
  const lineType = "monotone";

  const hoverPrice =
    hoverY != null && hoverY >= plot.top && hoverY <= plot.bottom
      ? yDomain[1] - ((hoverY - plot.top) / (plot.bottom - plot.top)) * (yDomain[1] - yDomain[0])
      : null;

  return (
    <ChartPanArea total={data.length} range={brushRange} onChange={onBrushChange}>
      <div
        ref={wrapRef}
        className="relative"
        onMouseMove={(e) => {
          const rect = wrapRef.current?.getBoundingClientRect();
          setHoverY(rect ? e.clientY - rect.top : null);
        }}
        onMouseLeave={() => setHoverY(null)}
      >
        <ResponsiveContainer width="100%" height={height}>
          <ComposedChart
            data={data}
            margin={MARGIN}
            syncId={syncId}
            syncMethod="value"
            onMouseMove={(state) => {
              const s = state as { chartX?: number; activeCoordinate?: { x: number }; activeLabel?: unknown };
              setHover({
                x: s.activeCoordinate?.x ?? s.chartX ?? null,
                label: s.activeLabel != null ? String(s.activeLabel) : null,
              });
            }}
            onMouseLeave={() => setHover(null)}
          >
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeWidth={1} />
            <XAxis
              dataKey="date"
              height={XAXIS_HEIGHT}
              tickFormatter={(v) => formatAxisTick(v, data.length, spansMultipleYears)}
              tick={{ fontSize: 11, fill: "var(--chart-muted)" }}
              axisLine={{ stroke: "var(--chart-baseline)" }}
              tickLine={false}
              interval={tickInterval}
              minTickGap={24}
            />
            <YAxis
              tickFormatter={formatValue}
              tick={{ fontSize: 11, fill: "var(--chart-muted)" }}
              axisLine={false}
              tickLine={false}
              width={yAxisWidth}
              domain={yDomain}
              allowDataOverflow
              tickCount={6}
            />
            <Tooltip
              content={CustomTooltip}
              cursor={{ stroke: "var(--chart-baseline)", strokeWidth: 1, strokeDasharray: "3 3" }}
              isAnimationActive={false}
            />

            {mode === "percent" && <ReferenceLine y={0} stroke="var(--chart-baseline)" strokeWidth={1} />}

            {/* Наши промо-окна — заливка по датам действия акции, как сессии/события на бирже. */}
            {promoAreas.map((range) => (
              <ReferenceArea
                key={`${range.from}-${range.to}`}
                x1={range.from}
                x2={range.to}
                fill="var(--accent-600)"
                fillOpacity={0.045}
                ifOverflow="hidden"
              />
            ))}

            {/* «Коридор рынка» — диапазон min–max всех продавцов карточки. */}
            {showBand && (
              <Area
                type={lineType}
                dataKey="band"
                stroke="none"
                fill="var(--series-min)"
                fillOpacity={0.08}
                activeDot={false}
                isAnimationActive={false}
                legendType="none"
                tooltipType="none"
                connectNulls
              />
            )}

            {showRrp && (
              <ReferenceLine
                y={rrp}
                stroke="var(--chart-baseline)"
                strokeWidth={1}
                strokeDasharray="8 5"
                ifOverflow="hidden"
                label={{
                  value: `РРЦ ${formatNumber(rrp!)}`,
                  position: "insideBottomLeft",
                  fontSize: 10,
                  fill: "var(--chart-muted)",
                }}
              />
            )}

            {showMin && (
              <Line
                type={lineType}
                dataKey="min"
                stroke={SERIES_VAR.min}
                strokeWidth={1.5}
                strokeDasharray="4 3"
                dot={false}
                activeDot={{ r: 3.5, fill: SERIES_VAR.min, stroke: "var(--chart-surface)", strokeWidth: 2 }}
                isAnimationActive={false}
              />
            )}

            {visibleCompetitorIds.map((cid) => (
              <Line
                key={cid}
                type={lineType}
                dataKey={cid}
                stroke={getCompetitorColor(cid)}
                strokeWidth={1.5}
                strokeOpacity={0.85}
                dot={false}
                connectNulls={false}
                activeDot={{ r: 3.5, fill: getCompetitorColor(cid), stroke: "var(--chart-surface)", strokeWidth: 2 }}
                isAnimationActive={false}
              />
            ))}

            {indicators.ma7 && (
              <Line
                type="monotone"
                dataKey="ma7"
                stroke="var(--accent-400)"
                strokeWidth={1.25}
                strokeDasharray="2 3"
                dot={false}
                activeDot={false}
                isAnimationActive={false}
              />
            )}
            {indicators.ma30 && (
              <Line
                type="monotone"
                dataKey="ma30"
                stroke="var(--accent-800)"
                strokeWidth={1.25}
                strokeDasharray="6 4"
                dot={false}
                activeDot={false}
                isAnimationActive={false}
              />
            )}

            {/* Sulpak — drawn last so it renders on top and visually dominates. Its dot only
                appears on promo dates, as a ring annotation directly on the curve. */}
            <Line
              type={lineType}
              dataKey="our"
              stroke={SERIES_VAR.our}
              strokeWidth={2.75}
              dot={<PromoAnnotationDot />}
              activeDot={{ r: 4, fill: SERIES_VAR.our, stroke: "var(--chart-surface)", strokeWidth: 2 }}
              isAnimationActive={false}
            />

            {/* Invisible — exists only so the promo price is available in the shared tooltip payload. */}
            <Line
              dataKey="promo"
              stroke="transparent"
              strokeWidth={0}
              dot={false}
              activeDot={false}
              isAnimationActive={false}
              legendType="none"
            />

            {/* Drag the handles to zoom into a date range (or drive it via brushRange/
                onBrushChange). Keyed on data.length: recharts' Brush keeps its own
                internal pixel-space scale across renders, so swapping in a differently
                sized data array while controlled briefly computes NaN geometry against
                the old scale — forcing a remount avoids that entirely. */}
            <Brush
              key={data.length}
              dataKey="date"
              height={BRUSH_HEIGHT}
              travellerWidth={8}
              gap={Math.max(1, Math.floor(data.length / 60))}
              startIndex={brushRange?.startIndex}
              endIndex={brushRange?.endIndex}
              onChange={(range) => {
                if (range.startIndex != null && range.endIndex != null) {
                  onBrushChange?.({ startIndex: range.startIndex, endIndex: range.endIndex });
                }
              }}
              tickFormatter={(i) => {
                const date = data[i]?.date;
                return date ? formatAxisTick(date, data.length, spansMultipleYears) : "";
              }}
              stroke="var(--chart-baseline)"
              fill="var(--chart-surface)"
            >
              <ComposedChart>
                <Line type="monotone" dataKey="our" stroke={SERIES_VAR.our} strokeWidth={1} dot={false} isAnimationActive={false} />
              </ComposedChart>
            </Brush>
          </ComposedChart>
        </ResponsiveContainer>

        {/* ---- HTML annotation layer (pointer-transparent): crosshair, axis labels, edge prices, events ---- */}
        <div className="pointer-events-none absolute inset-0">
          {/* Горизонталь crosshair + ценовой ярлык на оси — как на бирже. */}
          {hoverPrice != null && hoverY != null && (
            <>
              <div
                className="absolute border-t border-dashed"
                style={{ left: plot.left, width: plot.right - plot.left, top: hoverY, borderColor: "var(--chart-baseline)" }}
              />
              <div
                className="absolute -translate-y-1/2 rounded-sm bg-inverse px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-on-inverse"
                style={{ right: wrapWidth - plot.left + 4, top: hoverY }}
              >
                {formatValue(hoverPrice)}
              </div>
            </>
          )}
          {/* Дата-ярлык на оси X под вертикалью crosshair. */}
          {hover?.x != null && hover.label && hover.x >= plot.left && hover.x <= plot.right && (
            <div
              className="absolute -translate-x-1/2 whitespace-nowrap rounded-sm bg-inverse px-1.5 py-0.5 text-[10px] font-medium capitalize text-on-inverse"
              style={{ left: hover.x, top: plot.bottom + 4 }}
            >
              {formatAxisTick(hover.label, 10, spansMultipleYears)}
            </div>
          )}
          {/* Ярлыки текущих цен у правого края — по каждой видимой серии. Когда соседние
              значения близки, пилюли раздвигаются (MIN_GAP), и без соединителя было
              бы неясно, какой линии какая пилюля принадлежит — короткий "локоть" от
              истинной точки до пилюли снимает эту двусмысленность. */}
          <svg className="absolute overflow-visible" style={{ left: plot.right, top: 0, width: 1, height }}>
            {edgeLabels.map((e) =>
              Math.abs(e.y - e.trueY) > 2 ? (
                <polyline
                  key={e.key}
                  points={`0,${e.trueY} 7,${e.trueY} 15,${e.y}`}
                  fill="none"
                  stroke={e.color}
                  strokeWidth={1}
                  strokeOpacity={0.7}
                />
              ) : null
            )}
          </svg>
          {edgeLabels.map((e) => (
            <div
              key={e.key}
              className="absolute flex h-4 -translate-y-1/2 items-center rounded-sm px-1.5 text-[10px] font-semibold tabular-nums text-white"
              style={{ left: plot.right + 17, top: e.y, background: e.color, opacity: e.emphasized ? 1 : 0.92 }}
            >
              {formatValue(e.value)}
            </div>
          ))}
          {/* Лента событий на самой оси X — растёт вверх, в область графика, от
              линии оси (bottom-anchored), а не вниз — там сидят подписи дат и
              задевать их нельзя. Стебель садится точно на ось, кружки — над ним. */}
          {visibleMarkers.map(({ x, events: list }) => (
            <div
              key={x}
              className="absolute flex -translate-x-1/2 flex-col-reverse items-center"
              style={{ left: x, bottom: height - plot.bottom }}
              title={list.map((e) => e.text).join("\n")}
            >
              <span className="h-[6px] w-[1.5px] shrink-0" style={{ background: EVENT_META[list[0].type].color }} />
              <div className="mb-[1px] flex flex-col-reverse items-center gap-[3px]">
                {list.slice(0, 3).map((e, i) => (
                  <span
                    key={i}
                    className="block h-3 w-3 shrink-0 rounded-full border-2 shadow-[var(--shadow-sm)]"
                    style={{ background: EVENT_META[e.type].color, borderColor: "var(--chart-surface)" }}
                  />
                ))}
                {list.length > 3 && (
                  <span className="text-[10px] font-medium leading-none text-ink-muted">+{list.length - 3}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </ChartPanArea>
  );
}
