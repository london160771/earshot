const BARS = Object.freeze([6, 12, 18, 10, 4]);
const BAR_WIDTH = 3;
const BAR_GAP = 2;
const HEIGHT = 20;

export function BrandMark({ live = false }) {
  const width = BARS.length * (BAR_WIDTH + BAR_GAP) - BAR_GAP;
  return (
    <svg
      className={live ? 'brand-mark is-live' : 'brand-mark'}
      viewBox={`0 0 ${width} ${HEIGHT}`}
      width={width}
      height={HEIGHT}
      aria-hidden="true"
      focusable="false"
    >
      {BARS.map((h, i) => (
        <rect
          key={i}
          x={i * (BAR_WIDTH + BAR_GAP)}
          y={(HEIGHT - h) / 2}
          width={BAR_WIDTH}
          height={h}
          rx={BAR_WIDTH / 2}
          style={{ '--bar': i }}
        />
      ))}
    </svg>
  );
}
