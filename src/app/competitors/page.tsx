import { ArrowRight, MessageSquareText, Star } from "lucide-react";
import Link from "next/link";
import { formatNumber } from "@/lib/format";
import { COMPETITORS } from "@/lib/mock-data";

const SERIES_VAR: Record<string, string> = {
  "series-1": "var(--series-1)",
  "series-2": "var(--series-2)",
  "series-3": "var(--series-3)",
  "series-4": "var(--series-4)",
  "series-5": "var(--series-5)",
  "series-6": "var(--series-6)",
  "series-7": "var(--series-7)",
};

export default function CompetitorsPage() {
  return (
    <div className="mx-auto flex max-w-[1240px] flex-col gap-6 px-8 py-7">
      <div>
        <h1 className="text-[20px] font-semibold text-ink">Конкуренты</h1>
        <p className="mt-1 text-[13px] text-ink-secondary">
          Отслеживаемые кабинеты на Kaspi.kz — рейтинг, отзывы, охват и новые предложения
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {COMPETITORS.map((c) => (
          <Link
            key={c.id}
            href={`/competitor/${c.id}`}
            className="group flex flex-col gap-4 rounded-lg border border-hairline bg-card p-5 shadow-[var(--shadow-sm)] transition-colors hover:border-accent-300"
          >
            <div className="flex items-center gap-3">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[13px] font-semibold text-white"
                style={{ background: SERIES_VAR[c.seriesColor] }}
              >
                {c.initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold text-ink">{c.name}</p>
                <p className="truncate text-[11.5px] text-ink-muted">{c.cabinetName}</p>
              </div>
            </div>

            <div className="flex items-center gap-4 text-[12.5px] text-ink-secondary">
              <span className="flex items-center gap-1.5">
                <Star size={13} className="text-ink-muted" />
                {c.rating.toFixed(2)}
              </span>
              <span className="flex items-center gap-1.5">
                <MessageSquareText size={13} className="text-ink-muted" />
                {formatNumber(c.reviewCount)}
              </span>
              <span className="text-ink-muted">{c.citiesCovered} городов</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {c.categoriesCovered.slice(0, 3).map((cat) => (
                <span key={cat} className="rounded-full bg-sunken px-2 py-0.5 text-[11px] text-ink-secondary">
                  {cat}
                </span>
              ))}
              {c.categoriesCovered.length > 3 && (
                <span className="rounded-full bg-sunken px-2 py-0.5 text-[11px] text-ink-muted">
                  +{c.categoriesCovered.length - 3}
                </span>
              )}
            </div>

            <span className="flex items-center gap-1 text-[12px] font-medium text-accent-700 opacity-0 transition-opacity group-hover:opacity-100">
              Профиль конкурента
              <ArrowRight size={13} />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
