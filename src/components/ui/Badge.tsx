import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import type { ReactNode } from "react";

export type BadgeVariant = "good" | "warning" | "serious" | "critical" | "neutral" | "accent";

const VARIANT_CLASS: Record<BadgeVariant, string> = {
  good: "bg-good-bg text-good",
  warning: "bg-warning-bg text-warning",
  serious: "bg-serious-bg text-serious",
  critical: "bg-critical-bg text-critical",
  neutral: "bg-sunken text-ink-secondary",
  accent: "bg-accent-50 text-accent-700",
};

export function Badge({
  variant = "neutral",
  icon,
  children,
}: {
  variant?: BadgeVariant;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-medium ${VARIANT_CLASS[variant]}`}
    >
      {icon}
      {children}
    </span>
  );
}

export function TrendBadge({
  value,
  suffix = "",
  invert = false,
  neutralZero = true,
}: {
  value: number;
  suffix?: string;
  /** true when a lower/negative value is the good outcome (e.g. rank) */
  invert?: boolean;
  neutralZero?: boolean;
}) {
  if (value === 0 && neutralZero) {
    return (
      <Badge variant="neutral" icon={<Minus size={11} />}>
        0{suffix}
      </Badge>
    );
  }
  const isPositiveOutcome = invert ? value < 0 : value > 0;
  const variant: BadgeVariant = isPositiveOutcome ? "good" : "critical";
  const Icon = value > 0 ? ArrowUp : ArrowDown;
  return (
    <Badge variant={variant} icon={<Icon size={11} />}>
      {Math.abs(value)}
      {suffix}
    </Badge>
  );
}
