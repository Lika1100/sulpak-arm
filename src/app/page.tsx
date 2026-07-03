import { BarChart3, Bell, Building2, LineChart } from "lucide-react";
import Link from "next/link";
import { OpenNotificationsButton } from "@/components/notifications/OpenNotificationsButton";
import { TrendBadge } from "@/components/ui/Badge";
import { ModuleCard } from "@/components/ui/ModuleCard";
import { StatTile } from "@/components/ui/StatTile";
import { formatRelativeTime, formatTenge } from "@/lib/format";
import { COMPETITORS, DEFAULT_PRODUCT_ID, NOTIFICATIONS, PRODUCTS } from "@/lib/mock-data";

const SEVERITY_DOT_CLASS: Record<string, string> = {
  good: "bg-good",
  warning: "bg-warning",
  serious: "bg-serious",
  critical: "bg-critical",
};

export default function OverviewPage() {
  const avgRank = PRODUCTS.reduce((sum, p) => sum + p.rank, 0) / PRODUCTS.length;
  const atRisk = PRODUCTS.filter((p) => p.rank > 5).length;
  const unread = NOTIFICATIONS.filter((n) => !n.read).length;

  const attention = [...PRODUCTS].sort((a, b) => b.rank - a.rank || a.rankDelta7d - b.rankDelta7d).slice(0, 5);
  const feed = NOTIFICATIONS.slice(0, 5);

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-8 py-7">
      <div>
        <h1 className="text-[20px] font-semibold text-ink">Обзор</h1>
        <p className="mt-1 text-[13px] text-ink-secondary">
          Мониторинг цен конкурентов и репрайсинг на Kaspi.kz · пилотный город Алматы
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <ModuleCard
          href={`/product/${DEFAULT_PRODUCT_ID}`}
          icon={BarChart3}
          title="Аналитика продаж и товаров"
          description="Цены, позиции и статусы наличия по всей отслеживаемой номенклатуре"
          stat={<span className="text-[12px] text-ink-muted">{PRODUCTS.length} карточек в демо-каталоге</span>}
        />
        <ModuleCard
          href="/competitors"
          icon={Building2}
          title="Конкуренты и уведомления"
          description="Профили кабинетов конкурентов, рейтинг, отзывы и новые предложения"
          stat={<span className="text-[12px] text-ink-muted">{COMPETITORS.length} кабинетов отслеживается</span>}
        />
        <ModuleCard
          href={`/product/${DEFAULT_PRODUCT_ID}`}
          icon={LineChart}
          title="Аналитика цен и дашборды"
          description="Цена во времени против конкурентов, по городам и площадкам"
          stat={<span className="text-[12px] text-ink-muted">Обновлено {formatRelativeTime(NOTIFICATIONS[0].timestamp)}</span>}
        />
      </div>

      <div className="grid grid-cols-4 gap-4">
        <StatTile label="SKU под мониторингом" value="18 420" caption="из них 20 000 приоритетных" />
        <StatTile
          label="Средняя позиция"
          value={avgRank.toFixed(1)}
          caption="среди отслеживаемых кабинетов"
        />
        <StatTile label="SKU вне топ-5" value={String(atRisk)} caption="требуют репрайсинга" icon={Bell} />
        <StatTile label="Открытых уведомлений" value={String(unread)} caption="за последние 7 дней" />
      </div>

      <div className="grid grid-cols-[1.6fr_1fr] gap-4">
        <div className="rounded-lg border border-hairline bg-card p-5 shadow-[var(--shadow-sm)]">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[13.5px] font-semibold text-ink">Требует внимания</h2>
            <Link href={`/product/${DEFAULT_PRODUCT_ID}`} className="text-[12px] font-medium text-accent-700 hover:underline">
              Все SKU
            </Link>
          </div>
          <table className="w-full border-collapse text-[12.5px]">
            <thead>
              <tr className="border-b border-hairline text-left text-[11px] uppercase tracking-wide text-ink-muted">
                <th className="pb-2 font-medium">Товар</th>
                <th className="pb-2 font-medium text-right">Наша цена</th>
                <th className="pb-2 pl-4 text-right font-medium">Позиция</th>
                <th className="pb-2 pl-4 text-right font-medium">Мин. конкурента</th>
              </tr>
            </thead>
            <tbody>
              {attention.map((p) => (
                <tr key={p.id} className="border-b border-hairline last:border-b-0">
                  <td className="py-2.5 pr-3">
                    <Link href={`/product/${p.id}`} className="font-medium text-ink hover:text-accent-700">
                      {p.name}
                    </Link>
                    <p className="mt-0.5 text-[11px] text-ink-muted">Артикул {p.article1c}</p>
                  </td>
                  <td className="py-2.5 text-right tabular-nums text-ink">{formatTenge(p.ourPrice)}</td>
                  <td className="py-2.5 pl-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <span className="tabular-nums text-ink">{p.rank}</span>
                      <TrendBadge value={p.rankDelta7d} invert />
                    </div>
                  </td>
                  <td className="py-2.5 pl-4 text-right tabular-nums text-ink-secondary">
                    {formatTenge(p.minCompetitorPrice)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-lg border border-hairline bg-card p-5 shadow-[var(--shadow-sm)]">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[13.5px] font-semibold text-ink">Последние события</h2>
            <OpenNotificationsButton className="text-[12px] font-medium text-accent-700 hover:underline">
              Все
            </OpenNotificationsButton>
          </div>
          <div className="flex flex-col">
            {feed.map((n) => (
              <div key={n.id} className="flex items-start gap-2.5 border-b border-hairline py-2.5 last:border-b-0">
                <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${SEVERITY_DOT_CLASS[n.severity]}`} />
                <div className="min-w-0">
                  <p className="text-[12.5px] font-medium leading-snug text-ink">{n.title}</p>
                  <p className="mt-0.5 line-clamp-1 text-[11.5px] text-ink-secondary">{n.detail}</p>
                  <p className="mt-1 text-[11px] text-ink-muted">{formatRelativeTime(n.timestamp)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
