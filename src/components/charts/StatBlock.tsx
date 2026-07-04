import type { ReactNode } from "react";

export function StatBlock({ label, value, trend }: { label: string; value: ReactNode; trend?: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[10.5px] font-medium uppercase tracking-wide text-ink-muted">{label}</span>
      <span className="flex items-center gap-1.5 tabular-nums text-[13px] font-semibold text-ink">
        {value}
        {trend}
      </span>
    </div>
  );
}

export function StatDivider() {
  return <div className="h-8 w-px bg-hairline" />;
}
