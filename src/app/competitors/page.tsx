import { ArrowRight, ArrowUp, ArrowDown, Minus, MessageSquareText, Star } from "lucide-react";
import Link from "next/link";
import { Sparkline } from "@/components/charts/Sparkline";
import { formatNumber } from "@/lib/format";
import { COMPETITORS, COMPETITOR_HISTORY } from "@/lib/mock-data";

const SERIES_VAR: Record<string, string> = {
  "series-1": "var(--series-1)",
  "series-2": "var(--series-2)",
  "series-3": "var(--series-3)",
  "series-4": "var(--series-4)",
  "series-5": "var(--series-5)",
  "series-6": "var(--series-6)",
  "series-7": "var(--series-7)",
};

// Plain colored text + arrow, no filled pill — a quieter way to show direction
// than a Badge when there are a dozen of these on one screen at once.
function DeltaText({ value, format }: { value: number; format: (v: number) => string }) {
  if (value === 0) {
    return (
      <span className="flex items-center gap-1 text-[11.5px] text-ink-muted">
        <Minus size={11} />0
      </span>
    );
  }
  const positive = value > 0;
  return (
    <span className={`flex items-center gap-1 text-[11.5px] font-medium ${positive ? "text-good" : "text-critical"}`}>
      {positive ? <ArrowUp size={11} /> : <ArrowDown size={11} />}
      {format(Math.abs(value))}
    </span>
  );
}

export default function CompetitorsPage() {
  return (
    <div className="mx-auto flex max-w-[1240px] flex-col gap-6 px-8 py-7">
      <div>
        <h1 className="text-[20px] font-semibold text-ink">Конкуренты</h1>
        <p className="mt-1 text-[13px] text-ink-secondary">
          Отслеживаемые кабинеты на Kaspi.kz — рейтинг, отзывы, охват и новые предложения
        </p>
      </div>

      <div className="grid grid-cols-3 items-stretch gap-4">
        {COMPETITORS.map((c) => {
          const color = SERIES_VAR[c.seriesColor];
          const ratingTrend = COMPETITOR_HISTORY[c.id]?.slice(-30).map((h) => h.rating) ?? [];

          return (
            <Link
              key={c.id}
              href={`/competitor/${c.id}`}
              className="group flex flex-col overflow-hidden rounded-lg border border-hairline bg-card shadow-[var(--shadow-sm)] transition-all hover:-translate-y-0.5 hover:border-hairline-strong hover:shadow-[var(--shadow-md)]"
            >
              <div className="flex flex-1 flex-col gap-4 p-5">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[13px] font-semibold text-white"
                    style={{ background: color }}
                  >
                    {c.initials}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold text-ink">{c.name}</p>
                    <p className="truncate text-[11.5px] text-ink-muted">
                      {c.cabinetName} · на Kaspi с {c.onKaspiSince}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-1.5 text-[12.5px] text-ink-secondary">
                      <Star size={13} className="text-ink-muted" />
                      <span className="font-semibold tabular-nums text-ink">{c.rating.toFixed(2)}</span>
                    </span>
                    <DeltaText value={c.ratingDelta30d} format={(v) => v.toFixed(1)} />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-1.5 text-[12.5px] text-ink-secondary">
                      <MessageSquareText size={13} className="text-ink-muted" />
                      <span className="font-semibold tabular-nums text-ink">{formatNumber(c.reviewCount)}</span>
                    </span>
                    <DeltaText value={c.reviewDelta30d} format={formatNumber} />
                  </div>
                </div>

                {ratingTrend.length > 1 && (
                  <div>
                    <Sparkline data={ratingTrend} color={color} height={28} />
                    <p className="mt-1 text-[10.5px] text-ink-muted">Рейтинг · 30 дней</p>
                  </div>
                )}

                <div>
                  <div className="mb-1.5 flex items-center justify-between text-[11px] text-ink-muted">
                    <span>Пересечение по SKU</span>
                    <span className="font-medium tabular-nums text-ink-secondary">{c.skuOverlap}%</span>
                  </div>
                  <div className="h-1 overflow-hidden rounded-full bg-sunken">
                    {/* Нейтральный серый для всех карточек — конкурента уже опознаём по
                        аватарке и спарклайну, а этой полосе не нужно ещё раз нести цвет. */}
                    <div className="h-full rounded-full bg-[var(--chart-muted)] opacity-40" style={{ width: `${c.skuOverlap}%` }} />
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-sunken px-2 py-0.5 text-[11px] text-ink-secondary">
                    {c.citiesCovered} городов
                  </span>
                  {c.categoriesCovered.slice(0, 2).map((cat) => (
                    <span key={cat} className="rounded-full bg-sunken px-2 py-0.5 text-[11px] text-ink-secondary">
                      {cat}
                    </span>
                  ))}
                  {c.categoriesCovered.length > 2 && (
                    <span className="rounded-full bg-sunken px-2 py-0.5 text-[11px] text-ink-muted">
                      +{c.categoriesCovered.length - 2}
                    </span>
                  )}
                </div>

                <span className="mt-auto flex items-center gap-1 pt-1 text-[12px] font-medium text-accent-700 opacity-0 transition-opacity group-hover:opacity-100">
                  Профиль конкурента
                  <ArrowRight size={13} />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
