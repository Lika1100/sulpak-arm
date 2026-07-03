"use client";

import {
  Building2,
  LayoutGrid,
  LineChart,
  Settings,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DEFAULT_PRODUCT_ID } from "@/lib/mock-data";

const NAV_ITEMS = [
  { href: "/", label: "Обзор", icon: LayoutGrid, match: (p: string) => p === "/" },
  {
    href: `/product/${DEFAULT_PRODUCT_ID}`,
    label: "Цены и конкуренты",
    icon: LineChart,
    match: (p: string) => p.startsWith("/product"),
  },
  {
    href: "/competitors",
    label: "Конкуренты",
    icon: Building2,
    match: (p: string) => p.startsWith("/competitor"),
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex h-full w-60 shrink-0 flex-col border-r border-hairline bg-card">
      <div className="flex h-14 items-center gap-2.5 border-b border-hairline px-5">
        <Image src="/sulpak-logo.svg" alt="Sulpak" width={78} height={28} priority />
        <span className="mt-0.5 rounded-sm bg-sunken px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-ink-muted">
          ARM
        </span>
      </div>

      <nav className="flex flex-1 flex-col gap-0.5 px-3 py-4">
        <p className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-wide text-ink-muted">
          Мониторинг
        </p>
        {NAV_ITEMS.map((item) => {
          const active = item.match(pathname);
          const ItemIcon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors ${
                active
                  ? "bg-accent-50 text-accent-700"
                  : "text-ink-secondary hover:bg-sunken hover:text-ink"
              }`}
            >
              <ItemIcon size={16} strokeWidth={2} className={active ? "text-accent-600" : "text-ink-muted"} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-hairline px-3 py-3">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium text-ink-secondary transition-colors hover:bg-sunken hover:text-ink"
        >
          <Settings size={16} strokeWidth={2} className="text-ink-muted" />
          Настройки
        </Link>
      </div>
    </aside>
  );
}
