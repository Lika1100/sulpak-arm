import { useMemo } from "react";
import { dailyVolatilityPct } from "@/lib/chart-analytics";
import { formatSigned, formatTenge } from "@/lib/format";
import { TrendBadge } from "@/components/ui/Badge";
import { StatBlock } from "@/components/charts/StatBlock";
import { rankOnDay } from "@/lib/mock-data";
import type { PricePoint } from "@/lib/types";

// Rolls the scoped date range into the kind of "day change / range" summary a
// stock ticker shows next to its chart — computed fresh whenever the period,
// city, or zoom selection changes upstream. Always fed DAILY points (the chart's
// Д/Н/М aggregation doesn't apply here — volatility and day counts are daily facts).
export function PricePeriodSummary({ points }: { points: PricePoint[] }) {
  const stats = useMemo(() => {
    const ourPrices = points.map((p) => p.ourPrice);
    const first = ourPrices[0];
    const last = ourPrices[ourPrices.length - 1];
    const min = Math.min(...ourPrices);
    const max = Math.max(...ourPrices);
    const changeAbs = last - first;
    const changePct = first ? Math.round((changeAbs / first) * 1000) / 10 : 0;
    let changeCount = 0;
    for (let i = 1; i < ourPrices.length; i++) {
      if (ourPrices[i] !== ourPrices[i - 1]) changeCount++;
    }
    let daysAtNo1 = 0;
    let daysAtMarketMin = 0;
    for (const p of points) {
      if (rankOnDay(p) === 1) daysAtNo1++;
      if ((p.promoPrice ?? p.ourPrice) <= p.minPrice) daysAtMarketMin++;
    }
    return {
      min,
      max,
      changeAbs,
      changePct,
      changeCount,
      daysAtNo1,
      daysAtMarketMin,
      volatility: dailyVolatilityPct(ourPrices),
      total: points.length,
    };
  }, [points]);

  // Grid, not flex-wrap-with-dividers: six blocks don't reliably fit one row at
  // this card's width, and a wrapped flex row left an orphaned divider dangling
  // at the break. A fixed 3-column grid always reads as two clean rows instead.
  return (
    <div className="mb-4 grid grid-cols-3 gap-x-8 gap-y-3 rounded-md bg-sunken px-4 py-3">
      <StatBlock
        label="Изменение за период"
        value={`${formatSigned(stats.changeAbs)} ₸`}
        trend={<TrendBadge value={stats.changePct} suffix="%" />}
      />
      <StatBlock label="Мин / Макс" value={`${formatTenge(stats.min)} – ${formatTenge(stats.max)}`} />
      <StatBlock label="Волатильность" value={`±${stats.volatility.toFixed(2)}% / день`} />
      <StatBlock label="Изменений цены" value={String(stats.changeCount)} />
      <StatBlock
        label="Дней на позиции №1"
        value={
          <>
            {stats.daysAtNo1}
            <span className="font-normal text-ink-muted"> из {stats.total}</span>
          </>
        }
      />
      <StatBlock
        label="Дней на мин. рынка"
        value={
          <>
            {stats.daysAtMarketMin}
            <span className="font-normal text-ink-muted"> из {stats.total}</span>
          </>
        }
      />
    </div>
  );
}
