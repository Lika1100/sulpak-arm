"use client";

import { useMemo } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TooltipContentProps } from "recharts";
import { formatNumber, formatTooltipDate } from "@/lib/format";
import { COMPETITORS } from "@/lib/mock-data";
import type { PricePoint } from "@/lib/types";

const SERIES_VAR: Record<string, string> = {
  our: "var(--series-our)",
  min: "var(--series-min)",
  technodom: "var(--series-1)",
  mechta: "var(--series-2)",
  alser: "var(--series-3)",
  evrika: "var(--series-4)",
  dns: "var(--series-5)",
  halykmarket: "var(--series-6)",
};

function competitorName(id: string): string {
  return COMPETITORS.find((c) => c.id === id)?.name ?? id;
}

type ChartDatum = {
  date: string;
  our: number;
  min: number;
  promo?: number;
} & Record<string, number | string | undefined>;

function CustomTooltip({ active, payload, label }: TooltipContentProps) {
  if (!active || !payload || payload.length === 0) return null;

  const rows = payload
    .filter((p) => p.value != null && p.dataKey !== "promo")
    .sort((a, b) => Number(b.value) - Number(a.value))
    .reverse();

  const promoEntry = payload.find((p) => p.dataKey === "promo" && p.value != null);

  return (
    <div className="min-w-[220px] rounded-md border border-hairline bg-overlay p-3 shadow-[var(--shadow-md)]">
      <p className="mb-2 text-[11.5px] font-medium capitalize text-ink-secondary">
        {formatTooltipDate(String(label))}
      </p>
      <div className="flex flex-col gap-1.5">
        {rows.map((row) => {
          const key = String(row.dataKey);
          const isOur = key === "our";
          const isMin = key === "min";
          const name = isOur ? "Sulpak (мы)" : isMin ? "Мин. цена рынка" : competitorName(key);
          return (
            <div key={key} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-[12px] text-ink-secondary">
                <span
                  className="inline-block h-[2px] w-3 rounded-full"
                  style={{ background: isMin ? "transparent" : (row.color as string), borderTop: isMin ? `2px dashed ${row.color}` : undefined }}
                />
                {name}
              </span>
              <span className={`tabular-nums text-[12.5px] ${isOur ? "font-semibold text-ink" : "text-ink"}`}>
                {formatNumber(Number(row.value))} ₸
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
              {formatNumber(Number(promoEntry.value))} ₸
            </span>
          </div>
        )}
      </div>
    </div>
  );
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
}: {
  points: PricePoint[];
  visibleCompetitorIds: string[];
  showMin: boolean;
}) {
  const data: ChartDatum[] = useMemo(
    () =>
      points.map((p) => {
        const row: ChartDatum = {
          date: p.date,
          our: p.ourPrice,
          min: p.minPrice,
          promo: p.promoPrice,
        };
        for (const cid of visibleCompetitorIds) {
          row[cid] = p.competitors[cid] ?? undefined;
        }
        return row;
      }),
    [points, visibleCompetitorIds]
  );

  const tickInterval = Math.max(0, Math.floor(data.length / 7) - 1);

  return (
    <ResponsiveContainer width="100%" height={380}>
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeWidth={1} />
        <XAxis
          dataKey="date"
          tickFormatter={(v) => formatTooltipDate(v).split(",")[0]}
          tick={{ fontSize: 11, fill: "var(--chart-muted)" }}
          axisLine={{ stroke: "var(--chart-baseline)" }}
          tickLine={false}
          interval={tickInterval}
          minTickGap={24}
        />
        <YAxis
          tickFormatter={(v) => formatNumber(v)}
          tick={{ fontSize: 11, fill: "var(--chart-muted)" }}
          axisLine={false}
          tickLine={false}
          width={64}
          domain={["dataMin - 5000", "dataMax + 5000"]}
        />
        <Tooltip
          content={CustomTooltip}
          cursor={{ stroke: "var(--chart-baseline)", strokeWidth: 1, strokeDasharray: "3 3" }}
          isAnimationActive={false}
        />

        {showMin && (
          <Line
            type="monotone"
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
            type="monotone"
            dataKey={cid}
            stroke={SERIES_VAR[cid] ?? "var(--chart-muted)"}
            strokeWidth={1.5}
            strokeOpacity={0.85}
            dot={false}
            connectNulls
            activeDot={{ r: 3.5, fill: SERIES_VAR[cid], stroke: "var(--chart-surface)", strokeWidth: 2 }}
            isAnimationActive={false}
          />
        ))}

        {/* Sulpak — drawn last so it renders on top and visually dominates. Its dot only
            appears on promo dates, as a ring annotation directly on the curve. */}
        <Line
          type="monotone"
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
      </LineChart>
    </ResponsiveContainer>
  );
}
