import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function StatTile({
  label,
  value,
  caption,
  trend,
  icon: Icon,
}: {
  label: string;
  value: string;
  caption?: string;
  trend?: ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-hairline bg-card p-4">
      <div className="flex items-center justify-between">
        <span className="text-[11.5px] font-medium uppercase tracking-wide text-ink-muted">{label}</span>
        {Icon && <Icon size={14} className="text-ink-muted" />}
      </div>
      <div className="flex items-baseline gap-2">
        <span className="tabular-nums text-[22px] font-semibold leading-none text-ink">{value}</span>
        {trend}
      </div>
      {caption && <span className="text-[11.5px] text-ink-secondary">{caption}</span>}
    </div>
  );
}
