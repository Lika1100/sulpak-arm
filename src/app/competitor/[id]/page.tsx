import {
  Boxes,
  Calendar,
  ChevronLeft,
  Layers,
  MapPin,
  MessageSquareText,
  Star,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TrendMiniChart } from "@/components/charts/TrendMiniChart";
import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { formatDateTime, formatNumber, formatPercent } from "@/lib/format";
import { COMPETITOR_HISTORY, eventsForCompetitor, getCompetitor } from "@/lib/mock-data";
import type { CompetitorEventType } from "@/lib/types";

const SERIES_VAR: Record<string, string> = {
  "series-1": "var(--series-1)",
  "series-2": "var(--series-2)",
  "series-3": "var(--series-3)",
  "series-4": "var(--series-4)",
  "series-5": "var(--series-5)",
  "series-6": "var(--series-6)",
  "series-7": "var(--series-7)",
};

const EVENT_META: Record<CompetitorEventType, { label: string; variant: "good" | "warning" | "serious" | "neutral" }> = {
  new_offer: { label: "Новое предложение", variant: "warning" },
  price_drop: { label: "Снижение цены", variant: "serious" },
  price_hike: { label: "Повышение цены", variant: "good" },
  out_of_stock: { label: "Нет в наличии", variant: "neutral" },
  back_in_stock: { label: "В наличии снова", variant: "good" },
  new_card: { label: "Новая карточка", variant: "warning" },
};

export default async function CompetitorProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const competitor = getCompetitor(id);
  if (!competitor) notFound();

  const history = COMPETITOR_HISTORY[id];
  const events = eventsForCompetitor(id).sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  const color = SERIES_VAR[competitor.seriesColor];

  return (
    <div className="mx-auto flex max-w-[1240px] flex-col gap-5 px-8 py-7">
      <Link href="/competitors" className="flex w-fit items-center gap-1 text-[12.5px] font-medium text-ink-secondary hover:text-ink">
        <ChevronLeft size={14} />
        Все конкуренты
      </Link>

      <div className="flex items-center gap-4">
        <div
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg text-[16px] font-semibold text-white"
          style={{ background: color }}
        >
          {competitor.initials}
        </div>
        <div>
          <h1 className="text-[19px] font-semibold text-ink">{competitor.name}</h1>
          <p className="mt-0.5 text-[12.5px] text-ink-secondary">
            Кабинет «{competitor.cabinetName}» · на Kaspi.kz с {competitor.onKaspiSince} года
          </p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <StatTile
          label="Рейтинг"
          value={competitor.rating.toFixed(2)}
          caption={`${competitor.ratingDelta30d >= 0 ? "+" : ""}${competitor.ratingDelta30d.toFixed(2)} за 30 дней`}
          icon={Star}
        />
        <StatTile
          label="Отзывы"
          value={formatNumber(competitor.reviewCount)}
          caption={`+${formatNumber(competitor.reviewDelta30d)} за 30 дней`}
          icon={MessageSquareText}
        />
        <StatTile label="Города покрытия" value={String(competitor.citiesCovered)} caption="из 10 отслеживаемых" icon={MapPin} />
        <StatTile
          label="Пересечение по SKU"
          value={formatPercent(competitor.skuOverlap)}
          caption="совпадает с нашей номенклатурой"
          icon={Layers}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader title="Динамика рейтинга" subtitle="180 дней" />
          <TrendMiniChart
            data={history.map((h) => ({ date: h.date, value: h.rating }))}
            color={color}
            metric="rating"
          />
        </Card>
        <Card>
          <CardHeader title="Динамика количества отзывов" subtitle="180 дней" />
          <TrendMiniChart
            data={history.map((h) => ({ date: h.date, value: h.reviews }))}
            color={color}
            metric="reviews"
          />
        </Card>
      </div>

      <div className="grid grid-cols-[1.6fr_1fr] gap-4">
        <Card padding="none">
          <div className="border-b border-hairline p-5 pb-4">
            <h2 className="text-[13.5px] font-semibold text-ink">Лента новых предложений и событий</h2>
          </div>
          <div className="flex flex-col">
            {events.map((event) => {
              const meta = EVENT_META[event.type];
              return (
                <div key={event.id} className="flex items-start gap-3 border-b border-hairline px-5 py-3.5 last:border-b-0">
                  <Badge variant={meta.variant}>{meta.label}</Badge>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-medium text-ink">{event.productName}</p>
                    <p className="mt-0.5 text-[12px] text-ink-secondary">{event.detail}</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-ink-muted">{formatDateTime(event.timestamp)}</span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <CardHeader title="Профиль кабинета" />
          <div className="flex flex-col gap-4">
            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-ink-muted">
                <Boxes size={12} />
                Категории на Kaspi
              </p>
              <div className="flex flex-wrap gap-1.5">
                {competitor.categoriesCovered.map((cat) => (
                  <Badge key={cat} variant="neutral">
                    {cat}
                  </Badge>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-ink-muted">
                <Calendar size={12} />
                На платформе
              </p>
              <p className="text-[12.5px] text-ink-secondary">с {competitor.onKaspiSince} года</p>
            </div>
            <div>
              <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-ink-muted">
                <MapPin size={12} />
                Охват городов
              </p>
              <p className="text-[12.5px] text-ink-secondary">{competitor.citiesCovered} из 10 приоритетных городов РК</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
