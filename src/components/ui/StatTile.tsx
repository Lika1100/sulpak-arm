import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function StatTile({
  label,
  value,
  caption,
  trend,
  icon: Icon,
  onClick,
  active,
}: {
  label: string;
  value: string;
  caption?: string;
  trend?: ReactNode;
  icon?: LucideIcon;
  /** Renders the tile as a button that drives some other view (e.g. switches which metric a chart plots). */
  onClick?: () => void;
  active?: boolean;
}) {
  const content = (
    <>
      <div className="flex items-center justify-between">
        <span className="text-[11.5px] font-medium uppercase tracking-wide text-ink-muted">{label}</span>
        {Icon && <Icon size={14} className="text-ink-muted" />}
      </div>
      <div className="flex items-baseline gap-2">
        <span className="tabular-nums text-[22px] font-semibold leading-none text-ink">{value}</span>
        {trend}
      </div>
      {caption && <span className="text-[11.5px] text-ink-secondary">{caption}</span>}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`flex flex-col gap-2 rounded-lg border p-4 text-left transition-colors ${
          active ? "border-accent-400 bg-card ring-1 ring-accent-400" : "border-hairline bg-card hover:border-hairline-strong"
        }`}
      >
        {content}
      </button>
    );
  }

  return <div className="flex flex-col gap-2 rounded-lg border border-hairline bg-card p-4">{content}</div>;
}
