function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

// Excel opens CSV natively; ru-RU locale defaults to ";" as the list separator
// and needs a BOM to render Cyrillic headers correctly.
export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const body = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(";")).join("\r\n");
  const blob = new Blob([`\uFEFF${body}`], { type: "text/csv;charset=utf-8;" });
  triggerDownload(blob, filename);
}

// Recharts styles its SVG via CSS custom properties (var(--series-1), etc.), which
// only resolve while the element is attached to this document. Serializing the raw
// <svg> for a standalone PNG loses that context, so we bake every computed style
// into attributes on a clone before rasterizing it through an offscreen canvas.
function inlineComputedStyles(svg: SVGSVGElement): SVGSVGElement {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const originals = svg.querySelectorAll<SVGElement>("*");
  const clones = clone.querySelectorAll<SVGElement>("*");
  const props = ["stroke", "fill", "stroke-width", "stroke-dasharray", "opacity", "font-size", "font-family"];

  originals.forEach((original, i) => {
    const target = clones[i];
    if (!target) return;
    const computed = window.getComputedStyle(original);
    for (const prop of props) {
      const value = computed.getPropertyValue(prop);
      if (value) target.setAttribute(prop, value);
    }
  });

  return clone;
}

export async function downloadSvgAsPng(svg: SVGSVGElement, filename: string, backgroundColor: string) {
  const width = svg.clientWidth || Number(svg.getAttribute("width")) || 800;
  const height = svg.clientHeight || Number(svg.getAttribute("height")) || 400;

  const clone = inlineComputedStyles(svg);
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));
  // Recharts sets width/height:100% inline, which needs a containing block —
  // absent once the SVG is decoded standalone via a blob URL. Pin it in px so
  // the rasterized image isn't sized against nothing.
  clone.style.width = `${width}px`;
  clone.style.height = `${height}px`;

  const svgString = new XMLSerializer().serializeToString(clone);
  const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
  const svgUrl = URL.createObjectURL(svgBlob);

  const scale = 2;
  const image = new Image();
  image.src = svgUrl;
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("Не удалось отрисовать график для экспорта"));
  });

  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    URL.revokeObjectURL(svgUrl);
    return;
  }
  ctx.scale(scale, scale);
  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);
  URL.revokeObjectURL(svgUrl);

  const pngBlob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  if (pngBlob) triggerDownload(pngBlob, filename);
}
