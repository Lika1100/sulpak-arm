"use client";

import { MapPin, Package, Store, Tag } from "lucide-react";
import { useMemo, useState } from "react";
import { PeriodSelector, type PeriodPreset } from "@/components/charts/PeriodSelector";
import { PriceHistoryChart } from "@/components/charts/PriceHistoryChart";
import { PriceLegend } from "@/components/charts/PriceLegend";
import { Badge, TrendBadge } from "@/components/ui/Badge";
import { StatTile } from "@/components/ui/StatTile";
import { ExportMenu } from "@/components/product/ExportMenu";
import { formatPercent, formatTenge } from "@/lib/format";
import { CITIES, COMPETITORS, MARKETPLACES } from "@/lib/mock-data";
import type { Product } from "@/lib/types";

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

function scalePrice(value: number, factor: number, step: number): number {
  if (factor === 1) return value;
  return Math.round((value * factor) / step) * step;
}

export function ProductDetailClient({ product }: { product: Product }) {
  const [period, setPeriod] = useState<PeriodPreset>("90d");
  const [customRange, setCustomRange] = useState({
    from: product.history[product.history.length - 90]?.date ?? product.history[0].date,
    to: product.history[product.history.length - 1].date,
  });
  const [cityId, setCityId] = useState("almaty");
  const [visibleCompetitorIds, setVisibleCompetitorIds] = useState<string[]>(
    product.trackedCompetitorIds.slice(0, 4)
  );
  const [showMin, setShowMin] = useState(true);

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

  function toggleCompetitor(id: string) {
    setVisibleCompetitorIds((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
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
          <ExportMenu />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4">
          <StatTile label="Наша цена" value={formatTenge(last.ourPrice)} caption={CITIES.find((c) => c.id === cityId)?.name} />
          <StatTile
            label="Позиция в карточке"
            value={String(product.rank)}
            trend={<TrendBadge value={product.rankDelta7d} invert />}
            caption={`из ${COMPETITORS.length + 1} продавцов · за 7 дней`}
          />
          <StatTile
            label="Мин. цена конкурента"
            value={formatTenge(last.minPrice)}
            caption={product.minCompetitorName}
          />
          <StatTile
            label="Разрыв до минимума"
            value={formatPercent(gapToMinPct, 1)}
            caption={gapToMinPct > 0 ? "мы дороже рынка" : "мы ниже рынка"}
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-md bg-sunken p-0.5">
              {MARKETPLACES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  disabled={!m.enabled}
                  className={`rounded px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
                    m.enabled
                      ? "bg-card text-ink shadow-[var(--shadow-sm)]"
                      : "cursor-not-allowed text-ink-muted"
                  }`}
                  title={m.enabled ? undefined : "Скоро"}
                >
                  {m.name}
                </button>
              ))}
            </div>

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
        <div className="rounded-lg border border-hairline bg-card p-5 shadow-[var(--shadow-sm)]">
          <PriceHistoryChart points={scopedHistory} visibleCompetitorIds={visibleCompetitorIds} showMin={showMin} />
          <PriceLegend
            trackedCompetitorIds={product.trackedCompetitorIds}
            visibleCompetitorIds={visibleCompetitorIds}
            onToggleCompetitor={toggleCompetitor}
            showMin={showMin}
            onToggleMin={() => setShowMin((v) => !v)}
            hasPromo={product.hasPromo}
          />
        </div>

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
