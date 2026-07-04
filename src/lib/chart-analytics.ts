import type { PricePoint } from "./types";

export type ChartInterval = "day" | "week" | "month";

export type ChartEventType = "price_drop" | "price_hike" | "out_of_stock" | "back_in_stock" | "promo_start";

export type ChartEvent = {
  date: string;
  type: ChartEventType;
  competitorId?: string;
  text: string;
};

// Simple moving average over possibly-gappy series: a window that contains a null
// (an out-of-stock stretch) still averages the values it does have, so the MA line
// doesn't vanish for a month because one competitor left the card for a week.
export function sma(values: Array<number | null | undefined>, window: number): Array<number | undefined> {
  const out: Array<number | undefined> = new Array(values.length).fill(undefined);
  let sum = 0;
  let count = 0;
  const queue: Array<number | null> = [];
  for (let i = 0; i < values.length; i++) {
    const v = values[i] ?? null;
    queue.push(v);
    if (v != null) {
      sum += v;
      count++;
    }
    if (queue.length > window) {
      const dropped = queue.shift();
      if (dropped != null) {
        sum -= dropped;
        count--;
      }
    }
    // Первую полную МА показываем только когда окно набралось — иначе хвост слева врёт.
    if (i >= window - 1 && count > 0) out[i] = sum / count;
  }
  return out;
}

function isoWeekKey(date: string): string {
  const d = new Date(date + "T00:00:00Z");
  // ISO week: четверг определяет год/номер недели
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day + 3);
  const firstThursday = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  const ftDay = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - ftDay + 3);
  const week = 1 + Math.round((d.getTime() - firstThursday.getTime()) / (7 * 86400000));
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

// Exchange-style timeframe aggregation. Each bucket closes on its last trading day:
// per-series value = close, market band = the true intra-bucket low/high (so a weekly
// candle still shows the spike that happened on Tuesday), promo = any promo in bucket.
export function aggregateHistory(points: PricePoint[], interval: ChartInterval): PricePoint[] {
  if (interval === "day" || points.length === 0) {
    return points.map((p) => ({ ...p, ...marketBand(p) }));
  }

  const keyOf = interval === "week" ? isoWeekKey : (date: string) => date.slice(0, 7);
  const buckets: PricePoint[][] = [];
  let currentKey = "";
  for (const p of points) {
    const key = keyOf(p.date);
    if (key !== currentKey) {
      buckets.push([]);
      currentKey = key;
    }
    buckets[buckets.length - 1].push(p);
  }

  return buckets.map((bucket) => {
    const close = bucket[bucket.length - 1];
    let low = Infinity;
    let high = -Infinity;
    for (const p of bucket) {
      const band = marketBand(p);
      low = Math.min(low, band.bandLow);
      high = Math.max(high, band.bandHigh);
    }
    const competitors: Record<string, number | null> = {};
    for (const cid of Object.keys(close.competitors)) {
      // close последнего дня, где продавец был в наличии — неделя без него даёт null (разрыв)
      let value: number | null = null;
      for (let i = bucket.length - 1; i >= 0; i--) {
        const v = bucket[i].competitors[cid];
        if (v != null) {
          value = v;
          break;
        }
      }
      competitors[cid] = value;
    }
    return {
      date: close.date,
      ourPrice: close.ourPrice,
      minPrice: Math.min(...bucket.map((p) => p.minPrice)),
      promoPrice: bucket.find((p) => p.promoPrice != null)?.promoPrice,
      competitors,
      bandLow: low,
      bandHigh: high,
    };
  });
}

// «Коридор рынка» — от самой низкой до самой высокой цены среди всех продавцов
// карточки (включая нас) в этот день. Глубина рынка одним взглядом.
function marketBand(p: PricePoint): { bandLow: number; bandHigh: number } {
  let low = Math.min(p.ourPrice, p.minPrice);
  let high = p.ourPrice;
  for (const v of Object.values(p.competitors)) {
    if (v == null) continue;
    if (v < low) low = v;
    if (v > high) high = v;
  }
  return { bandLow: low, bandHigh: high };
}

// Derives chart annotations from the data itself: competitor stock gaps, price moves
// beyond the threshold, and promo starts. Detection (not hand-authored markers) means
// aggregated timeframes automatically get aggregated events.
export function detectChartEvents(
  points: PricePoint[],
  competitorName: (id: string) => string,
  moveThresholdPct = 2
): ChartEvent[] {
  const events: ChartEvent[] = [];
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const cur = points[i];

    for (const cid of Object.keys(cur.competitors)) {
      const was = prev.competitors[cid];
      const now = cur.competitors[cid];
      if (was != null && now == null) {
        events.push({ date: cur.date, type: "out_of_stock", competitorId: cid, text: `${competitorName(cid)} — ушёл из наличия` });
      } else if (was == null && now != null) {
        events.push({ date: cur.date, type: "back_in_stock", competitorId: cid, text: `${competitorName(cid)} — снова в наличии` });
      } else if (was != null && now != null) {
        const deltaPct = ((now - was) / was) * 100;
        if (deltaPct <= -moveThresholdPct) {
          events.push({
            date: cur.date,
            type: "price_drop",
            competitorId: cid,
            text: `${competitorName(cid)} ↓ ${Math.abs(deltaPct).toFixed(1)}%`,
          });
        } else if (deltaPct >= moveThresholdPct) {
          events.push({
            date: cur.date,
            type: "price_hike",
            competitorId: cid,
            text: `${competitorName(cid)} ↑ ${deltaPct.toFixed(1)}%`,
          });
        }
      }
    }

    if (prev.promoPrice == null && cur.promoPrice != null) {
      events.push({ date: cur.date, type: "promo_start", text: "Старт нашей акции" });
    }
  }
  return events;
}

export function eventsByDate(events: ChartEvent[]): Map<string, ChartEvent[]> {
  const map = new Map<string, ChartEvent[]>();
  for (const e of events) {
    const list = map.get(e.date);
    if (list) list.push(e);
    else map.set(e.date, [e]);
  }
  return map;
}

// Средняя амплитуда дневного изменения нашей цены, в % — «спокойный» товар ~0.1%,
// товар в ценовой войне — 0.5%+.
export function dailyVolatilityPct(values: number[]): number {
  if (values.length < 2) return 0;
  const returns: number[] = [];
  for (let i = 1; i < values.length; i++) {
    if (values[i - 1] > 0) returns.push(((values[i] - values[i - 1]) / values[i - 1]) * 100);
  }
  if (returns.length === 0) return 0;
  const mean = returns.reduce((s, v) => s + v, 0) / returns.length;
  const variance = returns.reduce((s, v) => s + (v - mean) ** 2, 0) / returns.length;
  return Math.sqrt(variance);
}

// Google Finance-style: bucket resolution follows the selected range automatically
// instead of a separate manual control — short ranges stay daily, long ranges
// aggregate into weekly closes so 365 daily steps don't turn into visual noise.
export function autoInterval(points: PricePoint[]): ChartInterval {
  if (points.length < 2) return "day";
  const spanDays = Math.round(
    (new Date(points[points.length - 1].date).getTime() - new Date(points[0].date).getTime()) / 86400000
  );
  return spanDays > 150 ? "week" : "day";
}

/** Котировка серии за видимое окно графика: текущая цена + изменение за окно, %. */
export type SeriesQuote = { price: number; changePct: number };

// Google Finance-style watchlist quotes for the legend: for every series, the price
// at the right edge of the zoom window and its % change across that window.
export function computeQuotes(
  points: PricePoint[],
  competitorIds: string[],
  range?: { startIndex: number; endIndex: number }
): Record<string, SeriesQuote> {
  const slice = range ? points.slice(range.startIndex, range.endIndex + 1) : points;
  if (slice.length === 0) return {};

  const quotes: Record<string, SeriesQuote> = {};
  const series: Array<[string, (p: PricePoint) => number | null]> = [
    ["our", (p) => p.ourPrice],
    ["min", (p) => p.minPrice],
    ...competitorIds.map((cid): [string, (p: PricePoint) => number | null] => [cid, (p) => p.competitors[cid] ?? null]),
  ];
  for (const [key, get] of series) {
    let first: number | null = null;
    let last: number | null = null;
    for (const p of slice) {
      const v = get(p);
      if (v == null) continue;
      if (first == null) first = v;
      last = v;
    }
    if (first == null || last == null) continue;
    quotes[key] = { price: last, changePct: first > 0 ? Math.round(((last - first) / first) * 1000) / 10 : 0 };
  }
  return quotes;
}

// Contiguous stretches where a promo was active — rendered as shaded chart regions.
export function promoRanges(points: PricePoint[]): Array<{ from: string; to: string }> {
  const ranges: Array<{ from: string; to: string }> = [];
  let start: string | null = null;
  for (let i = 0; i < points.length; i++) {
    const active = points[i].promoPrice != null;
    if (active && start == null) start = points[i].date;
    if (!active && start != null) {
      ranges.push({ from: start, to: points[i - 1].date });
      start = null;
    }
  }
  if (start != null) ranges.push({ from: start, to: points[points.length - 1].date });
  return ranges;
}
