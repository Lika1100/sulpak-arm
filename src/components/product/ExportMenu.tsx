"use client";

import { Check, ChevronDown, Download, FileSpreadsheet, Image as ImageIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";

export function ExportMenu({
  onExportExcel,
  onExportImage,
}: {
  onExportExcel: () => void;
  onExportImage: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  function handleExport(kind: "xlsx" | "png") {
    if (kind === "xlsx") onExportExcel();
    else onExportImage();
    setDone(kind);
    setOpen(false);
    window.setTimeout(() => setDone(null), 2200);
  }

  return (
    <div className="relative">
      <Button variant="secondary" onClick={() => setOpen((v) => !v)}>
        <Download size={13} />
        Экспорт
        <ChevronDown size={12} className="text-ink-muted" />
      </Button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-40 mt-1.5 w-56 overflow-hidden rounded-md border border-hairline bg-overlay py-1 shadow-[var(--shadow-md)]">
            <button
              type="button"
              onClick={() => handleExport("xlsx")}
              className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[12.5px] text-ink-secondary hover:bg-sunken hover:text-ink"
            >
              <FileSpreadsheet size={14} className="text-ink-muted" />
              Выгрузить в Excel
            </button>
            <button
              type="button"
              onClick={() => handleExport("png")}
              className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[12.5px] text-ink-secondary hover:bg-sunken hover:text-ink"
            >
              <ImageIcon size={14} className="text-ink-muted" />
              Сохранить график как изображение
            </button>
          </div>
        </>
      )}
      {done && (
        <div className="absolute right-0 top-full z-40 mt-1.5 flex items-center gap-1.5 whitespace-nowrap rounded-md border border-hairline bg-overlay px-3 py-1.5 text-[12px] text-good shadow-[var(--shadow-md)]">
          <Check size={12} />
          {done === "xlsx" ? "Файл сформирован" : "Изображение сохранено"}
        </div>
      )}
    </div>
  );
}
