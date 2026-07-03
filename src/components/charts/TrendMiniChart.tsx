"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { TooltipContentProps } from "recharts";
import { formatCompact, formatNumber, formatTooltipDate } from "@/lib/format";

export type TrendMetric = "rating" | "reviews";

const METRIC_FORMATTER: Record<TrendMetric, (v: number) => string> = {
  rating: (v) => v.toFixed(2),
  reviews: (v) => `${formatNumber(v)} отзывов`,
};

// Rounds the axis domain to a step that suits the metric's scale, so a tight
// range (e.g. rating 4.5–4.8) doesn't get flattened by a generic floor/ceil to whole numbers.
const METRIC_DOMAIN_STEP: Record<TrendMetric, number> = {
  rating: 0.05,
  reviews: 1000,
};

function makeTooltip(valueFormatter: (v: number) => string, seriesColor: string) {
  return function MiniTooltip({ active, payload, label }: TooltipContentProps) {
    if (!active || !payload || payload.length === 0) return null;
    return (
      <div className="rounded-md border border-hairline bg-overlay px-3 py-2 shadow-[var(--shadow-md)]">
        <p className="text-[11px] text-ink-muted">{formatTooltipDate(String(label))}</p>
        <p className="mt-0.5 flex items-center gap-1.5 text-[12.5px] font-semibold text-ink">
          <span className="inline-block h-[2px] w-3 rounded-full" style={{ background: seriesColor }} />
          {valueFormatter(Number(payload[0].value))}
        </p>
      </div>
    );
  };
}

export function TrendMiniChart({
  data,
  color,
  metric,
}: {
  data: { date: string; value: number }[];
  color: string;
  metric: TrendMetric;
}) {
  const valueFormatter = METRIC_FORMATTER[metric];
  const Tip = makeTooltip(valueFormatter, color);
  const step = METRIC_DOMAIN_STEP[metric];
  return (
    <ResponsiveContainer width="100%" height={180}>
      <AreaChart data={data} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis
          dataKey="date"
          tickFormatter={(v) => formatTooltipDate(v).split(",")[0]}
          tick={{ fontSize: 10.5, fill: "var(--chart-muted)" }}
          axisLine={{ stroke: "var(--chart-baseline)" }}
          tickLine={false}
          minTickGap={40}
        />
        <YAxis
          tick={{ fontSize: 10.5, fill: "var(--chart-muted)" }}
          axisLine={false}
          tickLine={false}
          width={metric === "rating" ? 34 : 62}
          domain={[
            (min: number) => Math.floor(min / step) * step - step,
            (max: number) => Math.ceil(max / step) * step + step,
          ]}
          tickFormatter={(v) => (metric === "rating" ? v.toFixed(2) : formatCompact(v))}
        />
        <Tooltip content={Tip} cursor={{ stroke: "var(--chart-baseline)", strokeWidth: 1, strokeDasharray: "3 3" }} isAnimationActive={false} />
        <Area
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={2}
          fill={color}
          fillOpacity={0.1}
          isAnimationActive={false}
          dot={false}
          activeDot={{ r: 3.5, fill: color, stroke: "var(--chart-surface)", strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
