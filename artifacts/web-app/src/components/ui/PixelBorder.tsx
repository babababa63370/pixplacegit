const GRID = 22;
const ROWS = 7;
const HERO_COLOR = "#75e8ff";

// [cols_wide, height_in_rows_from_bottom]
// Inspiré de la référence : gros blocs, base haute (3), pics variés jusqu'à 7
const SEGMENTS: [number, number][] = [
  [3, 3],
  [4, 5],
  [2, 3],
  [3, 7],
  [2, 4],
  [1, 3],
  [5, 6],
  [2, 3],
  [4, 7],
  [1, 3],
  [3, 4],
  [2, 3],
  [4, 6],
  [3, 3],
  [2, 7],
  [1, 3],
  [3, 5],
  [2, 3],
  [5, 6],
  [1, 3],
  [3, 7],
  [2, 4],
  [4, 5],
  [2, 3],
  [3, 6],
  [1, 3],
  [4, 7],
  [2, 3],
  [3, 5],
  [2, 3],
  [4, 6],
  [3, 3],
  [2, 7],
  [1, 3],
  [3, 4],
  [2, 3],
];

function buildPath(): { d: string; totalW: number } {
  const totalW = SEGMENTS.reduce((s, [w]) => s + w * GRID, 0);
  const totalH = ROWS * GRID;

  let d = `M 0 ${totalH}`;
  let x = 0;

  for (const [cols, height] of SEGMENTS) {
    const topY = (ROWS - height) * GRID;
    const w = cols * GRID;
    d += ` L ${x} ${topY} L ${x + w} ${topY}`;
    x += w;
  }

  d += ` L ${totalW} ${totalH} Z`;
  return { d, totalW };
}

const { d, totalW } = buildPath();
const TOTAL_H = ROWS * GRID;

export default function PixelBorder() {
  return (
    <div style={{ background: HERO_COLOR, lineHeight: 0, display: "block" }}>
      <svg
        width="100%"
        height={TOTAL_H}
        viewBox={`0 0 ${totalW} ${TOTAL_H}`}
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path d={d} fill="#F0F4F8" />
      </svg>
    </div>
  );
}
