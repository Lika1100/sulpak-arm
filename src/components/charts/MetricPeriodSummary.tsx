import { useMemo } from "react";
import { TrendBadge } from "@/components/ui/Badge";
import { StatBlock, StatDivider } from "@/components/charts/StatBlock";

// Same "period summary" idea as PricePeriodSummary, generalized for a plain numeric
// series — used for the derived metrics (gap %, rank) that aren't priced in ₸.
export function MetricPeriodSummary({
  values,
  formatValue,
  invert = false,
}: {
  values: number[];
  formatValue: (v: number) => string;
  /** true when a lower value is the good outcome (e.g. rank) */
  invert?: boolean;
}) {
  const stats = useMemo(() => {
    const first = values[0];
    const last = values[values.length - 1];
    const min = Math.min(...values);
    const max = Math.max(...values);
    const avg = values.reduce((sum, v) => sum + v, 0) / values.length;
    const change = Math.round((last - first) * 10) / 10;
    let changeCount = 0;
    for (let i = 1; i < values.length; i++) {
      if (values[i] !== values[i - 1]) changeCount++;
    }
    return { min, max, avg, change, changeCount };
  }, [values]);

  return (
    <div className="mb-4 inline-flex flex-wrap items-center gap-x-5 gap-y-3 rounded-md bg-sunken px-4 py-3">
      <StatBlock label="Изменение за период" value={<TrendBadge value={stats.change} invert={invert} />} />
      <StatDivider />
      <StatBlock label="Мин / Макс" value={`${formatValue(stats.min)} – ${formatValue(stats.max)}`} />
      <StatDivider />
      <StatBlock label="Среднее" value={formatValue(stats.avg)} />
      <StatDivider />
      <StatBlock label="Изменений" value={String(stats.changeCount)} />
    </div>
  );
}
