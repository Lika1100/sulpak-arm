import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export function ModuleCard({
  href,
  icon: Icon,
  title,
  description,
  stat,
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string;
  stat?: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col justify-between rounded-lg border border-hairline bg-card p-5 shadow-[var(--shadow-sm)] transition-colors hover:border-accent-300"
    >
      <div>
        <div className="mb-3.5 flex h-9 w-9 items-center justify-center rounded-md bg-accent-50 text-accent-700">
          <Icon size={17} strokeWidth={2} />
        </div>
        <h3 className="text-[14.5px] font-semibold text-ink">{title}</h3>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-secondary">{description}</p>
      </div>
      <div className="mt-4 flex items-center justify-between">
        {stat ?? <span />}
        <span className="flex items-center gap-1 text-[12px] font-medium text-accent-700 opacity-0 transition-opacity group-hover:opacity-100">
          Открыть
          <ArrowRight size={13} />
        </span>
      </div>
    </Link>
  );
}
