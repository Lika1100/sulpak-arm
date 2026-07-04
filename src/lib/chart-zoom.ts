export type BrushRange = { startIndex: number; endIndex: number };

export function fullBrushRange(total: number): BrushRange {
  return { startIndex: 0, endIndex: Math.max(0, total - 1) };
}

export function clampBrushRange(startIndex: number, endIndex: number, total: number): BrushRange {
  let s = startIndex;
  let e = endIndex;
  if (s < 0) {
    e -= s;
    s = 0;
  }
  if (e > total - 1) {
    s -= e - (total - 1);
    e = total - 1;
  }
  s = Math.max(0, s);
  e = Math.min(total - 1, Math.max(e, s + 1));
  return { startIndex: s, endIndex: e };
}

export function zoomBrushRange(range: BrushRange, total: number, factor: number): BrushRange {
  const width = range.endIndex - range.startIndex + 1;
  const newWidth = Math.max(5, Math.min(total, Math.round(width * factor)));
  const center = (range.startIndex + range.endIndex) / 2;
  const newStart = Math.round(center - newWidth / 2);
  return clampBrushRange(newStart, newStart + newWidth - 1, total);
}

export function panBrushRange(range: BrushRange, total: number, direction: 1 | -1): BrushRange {
  const width = range.endIndex - range.startIndex + 1;
  const step = Math.max(1, Math.round(width * 0.25)) * direction;
  return clampBrushRange(range.startIndex + step, range.endIndex + step, total);
}
