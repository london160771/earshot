import { chartPath } from '../core/share/coverCard.js';

const WIDTH = 600;
const HEIGHT = 160;
const PAD = 8;
const GRID_LINES = Object.freeze([0.25, 0.5, 0.75]);
const DOT_RADIUS = 4;

function toXY(p) {
  return { x: PAD + p.x * (WIDTH - PAD * 2), y: PAD + (1 - p.y) * (HEIGHT - PAD * 2) };
}

export function ChartTrace({ points }) {
  const path = chartPath(points).map(toXY);
  const line = path.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const high = path.reduce((a, b) => (b.y < a.y ? b : a));
  const low = path.reduce((a, b) => (b.y > a.y ? b : a));
  return (
    <svg
      className="trace"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      {GRID_LINES.map((g) => (
        <line key={g} className="trace-grid" x1="0" x2={WIDTH} y1={g * HEIGHT} y2={g * HEIGHT} />
      ))}
      <polyline className="trace-line" points={line} vectorEffect="non-scaling-stroke" />
      <circle className="trace-dot" cx={high.x} cy={high.y} r={DOT_RADIUS} />
      <circle className="trace-dot trace-dot-low" cx={low.x} cy={low.y} r={DOT_RADIUS} />
    </svg>
  );
}
