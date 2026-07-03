"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { formatTenge } from "@/lib/format";
import { CATEGORY_TREE, PRODUCTS_BY_ID } from "@/lib/mock-data";

export function ProductNav({ activeProductId }: { activeProductId: string }) {
  const activeCategoryId = useMemo(() => {
    return CATEGORY_TREE.find((c) => c.productIds?.includes(activeProductId))?.id;
  }, [activeProductId]);
  const [openCategories, setOpenCategories] = useState<Set<string>>(
    () => new Set(activeCategoryId ? [activeCategoryId] : [])
  );

  function toggleCategory(id: string) {
    setOpenCategories((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="flex h-full w-72 shrink-0 flex-col border-r border-hairline bg-card">
      <div className="border-b border-hairline px-4 py-3">
        <p className="text-[11px] font-medium uppercase tracking-wide text-ink-muted">Категории</p>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-2">
        <div className="flex flex-col gap-0.5">
            {CATEGORY_TREE.map((category) => {
              const open = openCategories.has(category.id);
              return (
                <div key={category.id}>
                  <button
                    type="button"
                    onClick={() => toggleCategory(category.id)}
                    className="flex w-full items-center gap-1.5 rounded-md px-2 py-2 text-left text-[12.5px] font-medium text-ink hover:bg-sunken"
                  >
                    <ChevronRight
                      size={13}
                      className={`shrink-0 text-ink-muted transition-transform ${open ? "rotate-90" : ""}`}
                    />
                    {category.name}
                    <span className="ml-auto text-[11px] font-normal text-ink-muted">
                      {category.productIds?.length ?? 0}
                    </span>
                  </button>
                  {open && (
                    <div className="ml-4 flex flex-col gap-0.5 border-l border-hairline pl-2">
                      {category.productIds?.map((pid) => {
                        const product = PRODUCTS_BY_ID[pid];
                        if (!product) return null;
                        const active = pid === activeProductId;
                        return (
                          <Link
                            key={pid}
                            href={`/product/${pid}`}
                            className={`flex flex-col gap-0.5 rounded-md px-2.5 py-1.5 text-[12px] transition-colors ${
                              active ? "bg-accent-50 text-accent-700" : "text-ink-secondary hover:bg-sunken hover:text-ink"
                            }`}
                          >
                            <span className="leading-snug">{product.name}</span>
                            <span className="tabular-nums text-[11px] text-ink-muted">
                              {formatTenge(product.ourPrice)}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
