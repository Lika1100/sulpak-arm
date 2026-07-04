// Minimal inline trend line — no axes, no tooltip, no Recharts overhead. For a
// grid of small cards (competitor directory, etc.) where the point is "up or
// down at a glance", not an interactive chart.
export function Sparkline({
  data,
  color,
  height = 32,
}: {
  data: number[];
  color: string;
  height?: number;
}) {
  if (data.length < 2) return null;
  const width = 100;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((v - min) / span) * height;
    return `${x},${y.toFixed(2)}`;
  });
  const areaPoints = `0,${height} ${points.join(" ")} ${width},${height}`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="block w-full" style={{ height }}>
      <polygon points={areaPoints} fill={color} fillOpacity={0.05} stroke="none" />
      {/* non-scaling-stroke: the viewBox (100×h) is stretched ~7-8x wider to fill
          the card, which would otherwise inflate a "1.25" stroke into ~9-10 real
          px — this pins the stroke to literal screen pixels regardless of that
          scale, which is what actually made the line read as "жирная". */}
      <polyline
        points={points.join(" ")}
        fill="none"
        stroke={color}
        strokeWidth={1.25}
        strokeOpacity={0.7}
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
