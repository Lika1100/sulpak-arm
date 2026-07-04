"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { type BrushRange, clampBrushRange, panBrushRange } from "@/lib/chart-zoom";

type DragState = { startClientX: number; startRange: BrushRange; containerWidth: number };

// Wraps a chart so the plot area itself is the scroll surface: click-and-drag pans
// left/right (recharts' own brush "slide" drag doesn't fire reliably here — see
// PriceHistoryChart). The wheel/trackpad only ever pans, never zooms: a vertical
// scroll or two-finger swipe near the chart must not hijack the page's scroll, and
// a horizontal swipe steps left/right exactly like the toolbar's ‹ › buttons rather
// than tracking the swipe distance 1:1 (continuous panning felt like it fired a
// hundred tiny steps per flick). Zooming stays on the +/- buttons and the brush's
// own edge-drag handles.
export function ChartPanArea({
  children,
  total,
  range,
  onChange,
}: {
  children: ReactNode;
  total: number;
  range?: BrushRange;
  onChange?: (range: BrushRange) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const activeRef = useRef({ range, onChange, total });
  const wheelAccumRef = useRef(0);

  useEffect(() => {
    activeRef.current = { range, onChange, total };
  });

  useEffect(() => {
    function handleMouseMove(e: MouseEvent) {
      const drag = dragRef.current;
      const { onChange, total } = activeRef.current;
      if (!drag || !onChange) return;
      const deltaX = e.clientX - drag.startClientX;
      const visibleCount = drag.startRange.endIndex - drag.startRange.startIndex + 1;
      const indexDelta = Math.round((-deltaX / drag.containerWidth) * visibleCount);
      onChange(clampBrushRange(drag.startRange.startIndex + indexDelta, drag.startRange.endIndex + indexDelta, total));
    }
    function handleMouseUp() {
      dragRef.current = null;
      document.body.style.cursor = "";
    }
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    function handleWheel(e: WheelEvent) {
      const { range, onChange, total } = activeRef.current;
      if (!range || !onChange) return;
      // Leave the mini brush/timeline strip alone — it has its own drag handles,
      // and hijacking wheel events there blocks the page from scrolling normally
      // whenever the cursor happens to be over it.
      if ((e.target as Element | null)?.closest(".recharts-brush")) return;
      // Vertical scroll (mouse wheel, or the vertical part of a trackpad gesture)
      // passes straight through untouched — only a predominantly horizontal
      // swipe is ours to handle.
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;

      e.preventDefault();
      wheelAccumRef.current += e.deltaX;
      const STEP_THRESHOLD = 40;
      if (Math.abs(wheelAccumRef.current) < STEP_THRESHOLD) return;
      const direction = wheelAccumRef.current > 0 ? 1 : -1;
      wheelAccumRef.current = 0;
      onChange(panBrushRange(range, total, direction));
    }

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, []);

  function handleMouseDown(e: React.MouseEvent) {
    if (!range || !onChange || e.button !== 0) return;
    // Let the mini brush/timeline strip handle its own drags (resize handles, slide).
    if ((e.target as Element).closest(".recharts-brush")) return;
    const width = containerRef.current?.getBoundingClientRect().width;
    if (!width) return;
    dragRef.current = { startClientX: e.clientX, startRange: range, containerWidth: width };
    document.body.style.cursor = "grabbing";
  }

  const draggable = Boolean(range && onChange);

  return (
    <div
      ref={containerRef}
      onMouseDown={handleMouseDown}
      className={draggable ? "cursor-grab select-none" : undefined}
    >
      {children}
    </div>
  );
}
