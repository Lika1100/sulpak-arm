"use client";

import { MapPin, Maximize2, Package, Store, Tag } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { ChartFullscreenModal } from "@/components/charts/ChartFullscreenModal";
import { ChartIndicatorsMenu, DEFAULT_INDICATORS, type ChartIndicators } from "@/components/charts/ChartIndicatorsMenu";
import { ChartZoomToolbar } from "@/components/charts/ChartZoomToolbar";
import { MetricHistoryChart } from "@/components/charts/MetricHistoryChart";
import { MetricPeriodSummary } from "@/components/charts/MetricPeriodSummary";
import { PeriodSelector, type PeriodPreset } from "@/components/charts/PeriodSelector";
import { PriceHistoryChart, type ChartValueMode } from "@/components/charts/PriceHistoryChart";
import { PriceLegend } from "@/components/charts/PriceLegend";
import { PricePeriodSummary } from "@/components/charts/PricePeriodSummary";
import { Badge, TrendBadge } from "@/components/ui/Badge";
import { StatTile } from "@/components/ui/StatTile";
import { ExportMenu } from "@/components/product/ExportMenu";
import { MarketplaceFilter } from "@/components/product/MarketplaceFilter";
import { aggregateHistory, autoInterval, computeQuotes, detectChartEvents } from "@/lib/chart-analytics";
import { type BrushRange, fullBrushRange } from "@/lib/chart-zoom";
import { downloadCsv, downloadSvgAsPng } from "@/lib/export";
import { formatDateWithYear, formatPercent, formatTenge } from "@/lib/format";
import { CITIES, COMPETITORS, MARKETPLACES, rankOnDay } from "@/lib/mock-data";
import type { Product } from "@/lib/types";

type MetricTile = "price" | "min" | "gap" | "rank";

const PERIOD_DAYS: Record<PeriodPreset, number> = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
  "365d": 365,
  custom: 90,
};

const CITY_FACTOR: Record<string, number> = {
  almaty: 1,
  astana: 1.018,
  shymkent: 0.984,
  karaganda: 1.006,
};

const STOCK_LABEL: Record<Product["stockStatus"], { label: string; variant: "good" | "warning" | "critical" }> = {
  in_stock: { label: "В наличии", variant: "good" },
  low_stock: { label: "Заканчивается", variant: "warning" },
  out_of_stock: { label: "Нет в наличии", variant: "critical" },
};

// Сохраняет ритейл-окончания (…990) при пересчёте на город: скалируем «круглую»
// цену и возвращаем то же окончание.
function scalePrice(value: number, factor: number, step: number): number {
  if (factor === 1) return value;
  return Math.round(((value + 10) * factor) / step) * step - 10;
}

export function ProductDetailClient({ product }: { product: Product }) {
  const [period, setPeriod] = useState<PeriodPreset>("90d");
  const [customRange, setCustomRange] = useState({
    from: product.history[product.history.length - 90]?.date ?? product.history[0].date,
    to: product.history[product.history.length - 1].date,
  });
  const [cityId, setCityId] = useState("almaty");
  const [selectedMarketplaceIds, setSelectedMarketplaceIds] = useState<string[]>(
    MARKETPLACES.filter((m) => m.enabled).map((m) => m.id)
  );
  const [visibleCompetitorIds, setVisibleCompetitorIds] = useState<string[]>(
    product.trackedCompetitorIds.slice(0, 4)
  );
  const [showMin, setShowMin] = useState(true);
  const [chartMode, setChartMode] = useState<ChartValueMode>("absolute");
  const [baselineKey, setBaselineKey] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [activeTile, setActiveTile] = useState<MetricTile>("price");
  const [indicators, setIndicators] = useState<ChartIndicators>(DEFAULT_INDICATORS);
  const chartRef = useRef<HTMLDivElement>(null);
  const chartMetric = activeTile === "min" ? "price" : activeTile;

  const priceStep = product.ourPrice >= 300_000 ? 1000 : product.ourPrice >= 150_000 ? 500 : 100;
  const cityFactor = CITY_FACTOR[cityId] ?? 1;

  const scopedHistory = useMemo(() => {
    let points = product.history;
    if (period === "custom") {
      points = points.filter((p) => p.date >= customRange.from && p.date <= customRange.to);
    } else {
      const days = PERIOD_DAYS[period];
      points = points.slice(-days);
    }
    if (cityFactor === 1) return points;
    return points.map((p) => ({
      ...p,
      ourPrice: scalePrice(p.ourPrice, cityFactor, priceStep),
      minPrice: scalePrice(p.minPrice, cityFactor, priceStep),
      promoPrice: p.promoPrice ? scalePrice(p.promoPrice, cityFactor, priceStep) : undefined,
      competitors: Object.fromEntries(
        Object.entries(p.competitors).map(([id, price]) => [
          id,
          price == null ? null : scalePrice(price, cityFactor, priceStep),
        ])
      ),
    }));
  }, [product.history, period, customRange, cityFactor, priceStep]);

  const last = scopedHistory[scopedHistory.length - 1];
  const gapToMinPct = ((last.ourPrice - last.minPrice) / last.minPrice) * 100;
  const stock = STOCK_LABEL[product.stockStatus];

  // Биржевой таймфрейм: та же история, агрегированная в закрытия недель/месяцев,
  // с честным intra-bucket коридором рынка. Разрешение подбирается по диапазону
  // автоматически (как в Google Finance) — отдельной ручки Д/Н/М нет, чтобы не
  // было бессмысленных комбинаций вроде «Неделя» + «по месяцам».
  const interval = useMemo(() => autoInterval(scopedHistory), [scopedHistory]);
  const displayedPoints = useMemo(() => aggregateHistory(scopedHistory, interval), [scopedHistory, interval]);
  const chartEvents = useMemo(
    () => detectChartEvents(displayedPoints, (id) => COMPETITORS.find((c) => c.id === id)?.name ?? id),
    [displayedPoints]
  );
  const rrp = product.rrp != null ? scalePrice(product.rrp, cityFactor, priceStep) : undefined;

  // Зум/тулбар работают над тем набором точек, который сейчас на графике.
  const activeDataLength = chartMetric === "price" ? displayedPoints.length : scopedHistory.length;

  const [brushRange, setBrushRange] = useState<BrushRange>(() => fullBrushRange(activeDataLength));

  // Resets the zoom window whenever the period/interval changes (data length changes)
  // or the metric tile is switched — a stale range would otherwise point at the wrong
  // slice. Adjusted during render (React's recommended pattern for this) rather than
  // in an effect, so the stale range is never passed to the chart on the changed render.
  const [prevResetKey, setPrevResetKey] = useState(`${activeDataLength}-${interval}-${activeTile}`);
  const resetKey = `${activeDataLength}-${interval}-${activeTile}`;
  if (resetKey !== prevResetKey) {
    setPrevResetKey(resetKey);
    setBrushRange(fullBrushRange(activeDataLength));
  }

  const quotes = useMemo(
    () => computeQuotes(displayedPoints, visibleCompetitorIds, brushRange),
    [displayedPoints, visibleCompetitorIds, brushRange]
  );

  const gapSeries = useMemo(
    () =>
      scopedHistory.map((p) => ({
        date: p.date,
        value: Math.round((((p.promoPrice ?? p.ourPrice) - p.minPrice) / p.minPrice) * 1000) / 10,
      })),
    [scopedHistory]
  );
  const rankSeries = useMemo(
    () => scopedHistory.map((p) => ({ date: p.date, value: rankOnDay(p) })),
    [scopedHistory]
  );

  function toggleCompetitor(id: string) {
    setVisibleCompetitorIds((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  }

  function toggleMarketplace(id: string) {
    setSelectedMarketplaceIds((prev) => (prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]));
  }

  function handleExportExcel() {
    const trackedCompetitors = product.trackedCompetitorIds.map(
      (cid) => COMPETITORS.find((c) => c.id === cid)?.name ?? cid
    );
    const header = ["Дата", "Sulpak (мы)", "Мин. цена рынка", ...trackedCompetitors];
    const rows = scopedHistory.map((p) => [
      p.date,
      p.ourPrice,
      p.minPrice,
      ...product.trackedCompetitorIds.map((cid) => p.competitors[cid] ?? ""),
    ]);
    downloadCsv(`${product.article1c}-price-history.csv`, [header, ...rows]);
  }

  async function handleExportImage() {
    const svg = chartRef.current?.querySelector<SVGSVGElement>(".recharts-surface");
    if (!svg) return;
    const background = getComputedStyle(chartRef.current!).backgroundColor;
    await downloadSvgAsPng(svg, `${product.article1c}-price-chart.png`, background);
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-5 px-8 py-7">
        {/* Header */}
        <div className="flex items-start justify-between gap-6">
          <div>
            <div className="flex items-center gap-1.5 text-[12px] text-ink-muted">
              {product.categoryPath.map((c, i) => (
                <span key={c} className="flex items-center gap-1.5">
                  {i > 0 && <span>/</span>}
                  {c}
                </span>
              ))}
            </div>
            <h1 className="mt-1 text-[19px] font-semibold leading-snug text-ink">{product.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-ink-secondary">
              <span className="flex items-center gap-1.5">
                <Tag size={12} className="text-ink-muted" />
                Артикул 1С {product.article1c}
              </span>
              <span className="flex items-center gap-1.5">
                <Store size={12} className="text-ink-muted" />
                Kaspi SKU {product.sku}
              </span>
              <span className="flex items-center gap-1.5">
                <Package size={12} className="text-ink-muted" />
                {product.brand}
              </span>
              <Badge variant={stock.variant}>{stock.label}</Badge>
              {product.hasPromo && <Badge variant="accent">{product.promoLabel ?? "Акция"}</Badge>}
            </div>
          </div>
          <ExportMenu onExportExcel={handleExportExcel} onExportImage={handleExportImage} />
        </div>

        {/* Stats — click a tile to plot that metric on the chart below */}
        <div className="grid grid-cols-4 gap-4">
          <StatTile
            label="Наша цена"
            value={formatTenge(last.ourPrice)}
            caption={CITIES.find((c) => c.id === cityId)?.name}
            onClick={() => setActiveTile("price")}
            active={activeTile === "price"}
          />
          <StatTile
            label="Позиция в карточке"
            value={String(product.rank)}
            trend={<TrendBadge value={product.rankDelta7d} invert />}
            caption={`из ${COMPETITORS.length + 1} продавцов · за 7 дней`}
            onClick={() => setActiveTile("rank")}
            active={activeTile === "rank"}
          />
          <StatTile
            label="Мин. цена конкурента"
            value={formatTenge(last.minPrice)}
            caption={product.minCompetitorName}
            onClick={() => {
              setActiveTile("min");
              setShowMin(true);
            }}
            active={activeTile === "min"}
          />
          <StatTile
            label="Разрыв до минимума"
            value={formatPercent(gapToMinPct, 1)}
            caption={gapToMinPct > 0 ? "мы дороже рынка" : "мы ниже рынка"}
            onClick={() => setActiveTile("gap")}
            active={activeTile === "gap"}
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <MarketplaceFilter
              marketplaces={MARKETPLACES}
              selectedIds={selectedMarketplaceIds}
              onToggle={toggleMarketplace}
            />

            <div className="relative flex items-center gap-1.5 rounded-md border border-hairline px-2.5 py-1.5">
              <MapPin size={13} className="text-ink-muted" />
              <select
                value={cityId}
                onChange={(e) => setCityId(e.target.value)}
                className="bg-transparent text-[12px] font-medium text-ink focus:outline-none"
              >
                {CITIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <PeriodSelector
            value={period}
            onChange={setPeriod}
            customRange={customRange}
            onCustomRangeChange={setCustomRange}
          />
        </div>

        {/* Chart */}
        <div ref={chartRef} className="rounded-lg border border-hairline bg-card p-5 shadow-[var(--shadow-sm)]">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[13.5px] font-semibold text-ink">
              {chartMetric === "price"
                ? "Динамика цены"
                : chartMetric === "gap"
                  ? "Разрыв до минимума во времени"
                  : "Позиция в карточке во времени"}
            </h2>
            {chartMetric === "price" && (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 rounded-md bg-sunken p-0.5">
                  <button
                    type="button"
                    onClick={() => setChartMode("absolute")}
                    title="Цена в тенге"
                    className={`rounded px-2.5 py-1 text-[12px] font-medium transition-colors ${
                      chartMode === "absolute" ? "bg-card text-ink shadow-[var(--shadow-sm)]" : "text-ink-secondary hover:text-ink"
                    }`}
                  >
                    ₸
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMode("percent")}
                    title="Изменение от начала периода, %"
                    className={`rounded px-2.5 py-1 text-[12px] font-medium transition-colors ${
                      chartMode === "percent" ? "bg-card text-ink shadow-[var(--shadow-sm)]" : "text-ink-secondary hover:text-ink"
                    }`}
                  >
                    %
                  </button>
                </div>
                <ChartIndicatorsMenu value={indicators} onChange={setIndicators} />
                <button
                  type="button"
                  onClick={() => setFullscreen(true)}
                  title="Развернуть на весь экран"
                  className="flex h-7 w-7 items-center justify-center rounded-md text-ink-secondary transition-colors hover:bg-sunken hover:text-ink"
                >
                  <Maximize2 size={14} />
                </button>
              </div>
            )}
          </div>

          <ChartZoomToolbar
            range={brushRange}
            total={activeDataLength}
            onChange={setBrushRange}
            rangeLabel={(() => {
              const activePoints = chartMetric === "price" ? displayedPoints : scopedHistory;
              return `${formatDateWithYear(activePoints[brushRange.startIndex]?.date ?? activePoints[0].date)} – ${formatDateWithYear(
                activePoints[brushRange.endIndex]?.date ?? activePoints[activePoints.length - 1].date
              )}`;
            })()}
          />

          {chartMetric === "price" && (
            <>
              <PricePeriodSummary points={scopedHistory} />
              <PriceHistoryChart
                points={displayedPoints}
                visibleCompetitorIds={visibleCompetitorIds}
                showMin={showMin}
                mode={chartMode}
                brushRange={brushRange}
                onBrushChange={setBrushRange}
                baselineKey={baselineKey}
                indicators={indicators}
                rrp={rrp}
                events={chartEvents}
                syncId="sulpak-price"
              />
              <PriceLegend
                trackedCompetitorIds={product.trackedCompetitorIds}
                visibleCompetitorIds={visibleCompetitorIds}
                onToggleCompetitor={toggleCompetitor}
                showMin={showMin}
                onToggleMin={() => setShowMin((v) => !v)}
                hasPromo={product.hasPromo}
                mode={chartMode}
                baselineKey={baselineKey}
                onSetBaseline={setBaselineKey}
                quotes={quotes}
              />
            </>
          )}

          {chartMetric === "gap" && (
            <>
              <MetricPeriodSummary values={gapSeries.map((p) => p.value)} formatValue={(v) => formatPercent(v, 1)} />
              <MetricHistoryChart
                data={gapSeries}
                color="var(--series-our)"
                formatValue={(v) => formatPercent(v, 1)}
                zeroLine
                brushRange={brushRange}
                onBrushChange={setBrushRange}
              />
            </>
          )}

          {chartMetric === "rank" && (
            <>
              <MetricPeriodSummary values={rankSeries.map((p) => p.value)} formatValue={(v) => String(Math.round(v))} invert />
              <MetricHistoryChart
                data={rankSeries}
                color="var(--series-our)"
                formatValue={(v) => String(Math.round(v))}
                reversed
                brushRange={brushRange}
                onBrushChange={setBrushRange}
              />
            </>
          )}
        </div>

        {fullscreen && chartMetric === "price" && (
          <ChartFullscreenModal
            points={displayedPoints}
            dailyPoints={scopedHistory}
            trackedCompetitorIds={product.trackedCompetitorIds}
            visibleCompetitorIds={visibleCompetitorIds}
            onToggleCompetitor={toggleCompetitor}
            showMin={showMin}
            onToggleMin={() => setShowMin((v) => !v)}
            hasPromo={product.hasPromo}
            initialMode={chartMode}
            indicators={indicators}
            onIndicatorsChange={setIndicators}
            events={chartEvents}
            rrp={rrp}
            period={period}
            onPeriodChange={setPeriod}
            customRange={customRange}
            onCustomRangeChange={setCustomRange}
            onClose={() => setFullscreen(false)}
          />
        )}

        {/* Current cabinet prices table */}
        <div className="overflow-hidden rounded-lg border border-hairline bg-card p-5 shadow-[var(--shadow-sm)]">
          <h2 className="mb-4 text-[13.5px] font-semibold text-ink">Цены по кабинетам сейчас</h2>
          <table className="-mx-5 w-[calc(100%+2.5rem)] border-collapse text-[12.5px]">
            <thead>
              <tr className="border-b border-hairline text-left text-[11px] uppercase tracking-wide text-ink-muted">
                <th className="py-2 pl-5 font-medium">Продавец</th>
                <th className="py-2 pr-5 text-right font-medium">Цена</th>
                <th className="py-2 pl-4 pr-5 text-right font-medium">Δ к нашей цене</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-hairline bg-accent-50/40">
                <td className="py-2.5 pl-5 font-semibold text-ink">Sulpak (мы)</td>
                <td className="py-2.5 pr-5 text-right tabular-nums font-semibold text-ink">{formatTenge(last.ourPrice)}</td>
                <td className="py-2.5 pl-4 pr-5 text-right tabular-nums text-ink-muted">—</td>
              </tr>
              {product.trackedCompetitorIds.map((cid) => {
                const competitor = COMPETITORS.find((c) => c.id === cid);
                const price = last.competitors[cid];
                if (!competitor || price == null) return null;
                const delta = ((price - last.ourPrice) / last.ourPrice) * 100;
                return (
                  <tr key={cid} className="border-b border-hairline last:border-b-0">
                    <td className="py-2.5 pl-5 text-ink-secondary">{competitor.name}</td>
                    <td className="py-2.5 pr-5 text-right tabular-nums text-ink">{formatTenge(price)}</td>
                    <td className={`py-2.5 pl-4 pr-5 text-right tabular-nums ${delta < 0 ? "text-critical" : "text-good"}`}>
                      {formatPercent(delta, 1)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
