"use client";

import { ChevronLeft, ChevronRight, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { type BrushRange, fullBrushRange, panBrushRange, zoomBrushRange } from "@/lib/chart-zoom";

const BUTTON_CLASS =
  "flex h-7 w-7 items-center justify-center rounded-md border border-hairline text-ink-secondary transition-colors hover:bg-sunken hover:text-ink disabled:cursor-not-allowed disabled:opacity-40";

// Dragging the brush's own middle handle to pan doesn't fire reliably in this
// recharts build — these buttons are the dependable way to scroll a zoomed-in
// chart left/right (dragging the edge handles to resize/zoom does work fine).
export function ChartZoomToolbar({
  range,
  total,
  onChange,
  rangeLabel,
}: {
  range: BrushRange;
  total: number;
  onChange: (range: BrushRange) => void;
  rangeLabel?: string;
}) {
  const isFullRange = range.startIndex === 0 && range.endIndex === total - 1;

  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      {rangeLabel && <span className="tabular-nums text-[12px] text-ink-secondary">{rangeLabel}</span>}
      <div className="ml-auto flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onChange(panBrushRange(range, total, -1))}
          title="Прокрутить влево"
          className={BUTTON_CLASS}
        >
          <ChevronLeft size={14} />
        </button>
        <button
          type="button"
          onClick={() => onChange(zoomBrushRange(range, total, 1 / 0.6))}
          disabled={isFullRange}
          title="Уменьшить масштаб"
          className={BUTTON_CLASS}
        >
          <ZoomOut size={14} />
        </button>
        <button
          type="button"
          onClick={() => onChange(zoomBrushRange(range, total, 0.6))}
          title="Увеличить масштаб"
          className={BUTTON_CLASS}
        >
          <ZoomIn size={14} />
        </button>
        <button
          type="button"
          onClick={() => onChange(panBrushRange(range, total, 1))}
          title="Прокрутить вправо"
          className={BUTTON_CLASS}
        >
          <ChevronRight size={14} />
        </button>
        <button
          type="button"
          onClick={() => onChange(fullBrushRange(total))}
          disabled={isFullRange}
          title="Сбросить масштаб"
          className={BUTTON_CLASS}
        >
          <RotateCcw size={13} />
        </button>
      </div>
    </div>
  );
}
