"use client";

import { useMemo } from "react";
import {
  Brush,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TooltipContentProps } from "recharts";
import { ChartPanArea } from "@/components/charts/ChartPanArea";
import type { BrushRange } from "@/lib/chart-zoom";
import { formatAxisTick, formatTooltipDate } from "@/lib/format";

export type MetricSeriesPoint = { date: string; value: number };

function makeTooltip(color: string, formatValue: (v: number) => string, showYear: boolean) {
  return function MetricTooltip({ active, payload, label }: TooltipContentProps) {
    if (!active || !payload || payload.length === 0) return null;
    const value = payload[0]?.value;
    if (value == null) return null;
    return (
      <div className="min-w-[160px] rounded-md border border-hairline bg-overlay p-3 shadow-[var(--shadow-md)]">
        <p className="mb-1.5 text-[11.5px] font-medium capitalize text-ink-secondary">
          {formatTooltipDate(String(label), showYear)}
        </p>
        <p className="flex items-center gap-1.5 tabular-nums text-[13px] font-semibold text-ink">
          <span className="inline-block h-[2px] w-3 rounded-full" style={{ background: color }} />
          {formatValue(Number(value))}
        </p>
      </div>
    );
  };
}

// Single-series chart for derived metrics (gap %, rank) that don't fit
// PriceHistoryChart's multi-competitor ₸ layout.
export function MetricHistoryChart({
  data,
  color,
  formatValue,
  reversed = false,
  zeroLine = false,
  height = 380,
  brushRange,
  onBrushChange,
}: {
  data: MetricSeriesPoint[];
  color: string;
  formatValue: (v: number) => string;
  /** true for rank, where a lower value should plot higher on the axis */
  reversed?: boolean;
  zeroLine?: boolean;
  height?: number;
  brushRange?: BrushRange;
  onBrushChange?: (range: BrushRange) => void;
}) {
  const tickInterval = Math.max(0, Math.floor(data.length / 7) - 1);
  const spansMultipleYears =
    data.length > 1 && new Date(data[0].date).getFullYear() !== new Date(data[data.length - 1].date).getFullYear();
  const Tip = useMemo(
    () => makeTooltip(color, formatValue, spansMultipleYears),
    [color, formatValue, spansMultipleYears]
  );

  return (
    <ChartPanArea total={data.length} range={brushRange} onChange={onBrushChange}>
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeWidth={1} />
        <XAxis
          dataKey="date"
          tickFormatter={(v) => formatAxisTick(v, data.length, spansMultipleYears)}
          tick={{ fontSize: 11, fill: "var(--chart-muted)" }}
          axisLine={{ stroke: "var(--chart-baseline)" }}
          tickLine={false}
          interval={tickInterval}
          minTickGap={24}
        />
        <YAxis
          reversed={reversed}
          allowDecimals={false}
          tickFormatter={(v) => formatValue(v)}
          tick={{ fontSize: 11, fill: "var(--chart-muted)" }}
          axisLine={false}
          tickLine={false}
          width={56}
          domain={["dataMin", "dataMax"]}
        />
        <Tooltip
          content={Tip}
          cursor={{ stroke: "var(--chart-baseline)", strokeWidth: 1, strokeDasharray: "3 3" }}
          isAnimationActive={false}
        />
        {zeroLine && <ReferenceLine y={0} stroke="var(--chart-baseline)" strokeWidth={1} />}
        <Line
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={2.25}
          dot={false}
          activeDot={{ r: 4, fill: color, stroke: "var(--chart-surface)", strokeWidth: 2 }}
          isAnimationActive={false}
        />
        {/* Keyed on data.length — see PriceHistoryChart for why: recharts' Brush
            keeps its own pixel-space scale across renders, and swapping in a
            differently sized data array while controlled briefly produces NaN
            geometry against the old scale unless it's forced to remount fresh. */}
        <Brush
          key={data.length}
          dataKey="date"
          height={22}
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
          <LineChart>
            <Line type="monotone" dataKey="value" stroke={color} strokeWidth={1} dot={false} isAnimationActive={false} />
          </LineChart>
        </Brush>
      </LineChart>
    </ResponsiveContainer>
    </ChartPanArea>
  );
}
