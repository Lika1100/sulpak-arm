const tengeFormatter = new Intl.NumberFormat("ru-RU", {
  maximumFractionDigits: 0,
});

export function formatTenge(value: number): string {
  return `${tengeFormatter.format(Math.round(value))} ₸`;
}

export function formatNumber(value: number): string {
  return tengeFormatter.format(Math.round(value));
}

const compactFormatter = new Intl.NumberFormat("ru-RU", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export function formatCompact(value: number): string {
  return compactFormatter.format(value);
}

export function formatSigned(value: number): string {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${tengeFormatter.format(Math.abs(Math.round(value)))}`;
}

export function formatPercent(value: number, digits = 0): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(digits)}%`;
}

const shortDateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "short",
});

const shortDateYearFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const weekdayDateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "short",
  weekday: "short",
});

const weekdayDateYearFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "short",
  weekday: "short",
  year: "numeric",
});

const timeFormatter = new Intl.DateTimeFormat("ru-RU", {
  hour: "2-digit",
  minute: "2-digit",
});

export function formatShortDate(iso: string): string {
  return shortDateFormatter.format(new Date(iso));
}

export function formatDateWithYear(iso: string): string {
  return shortDateYearFormatter.format(new Date(iso));
}

// Weekday names ("пн", "вт"…) only read cleanly across ~1-2 weeks of chart ticks;
// beyond that they repeat with no date info, so longer ranges show "3 июл" instead.
// showYear disambiguates when the chart's underlying range crosses a calendar year
// (e.g. the "Год" period) — otherwise "3 июл" could mean either July.
export function formatAxisTick(iso: string, totalPoints: number, showYear = false): string {
  if (!iso) return "";
  if (totalPoints <= 9) return formatTooltipDate(iso).split(",")[0];
  return showYear ? formatDateWithYear(iso) : formatShortDate(iso);
}

export function formatTooltipDate(iso: string, showYear = false): string {
  return (showYear ? weekdayDateYearFormatter : weekdayDateFormatter).format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${shortDateFormatter.format(d)}, ${timeFormatter.format(d)}`;
}

export function formatRelativeTime(iso: string): string {
  const now = new Date("2026-07-03T15:40:00+05:00");
  const then = new Date(iso);
  const diffMs = now.getTime() - then.getTime();
  const diffMin = Math.round(diffMs / 60000);
  if (diffMin < 1) return "только что";
  if (diffMin < 60) return `${diffMin} мин назад`;
  const diffH = Math.round(diffMin / 60);
  if (diffH < 24) return `${diffH} ч назад`;
  const diffD = Math.round(diffH / 24);
  if (diffD === 1) return "вчера";
  if (diffD < 7) return `${diffD} дн назад`;
  return formatShortDate(iso);
}
