/**
 * Deterministic curved interlocking jigsaw SVG path generator.
 * Produces matching tabs/blanks between adjacent tiles while keeping
 * outer gallery borders perfectly straight.
 */

export interface JigsawPieceGeometry {
  col: number;
  row: number;
  index: number;
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  path: string;
}

function hashEdge(seed: number, a: number, b: number, c: number): number {
  const n = Math.sin(seed * 127.1 + a * 311.7 + b * 74.7 + c * 19.3) * 43758.5453;
  const frac = n - Math.floor(n);
  return frac > 0.5 ? 1 : -1;
}

export function buildJigsawGrid(
  width: number,
  height: number,
  cols: number,
  rows: number,
  seed: number
): JigsawPieceGeometry[] {
  const cw = width / cols;
  const ch = height / rows;
  const pieces: JigsawPieceGeometry[] = [];

  // Shared edge polarities so adjacent pieces interlock seamlessly
  const hEdges: number[][] = Array.from({ length: rows + 1 }, (_, r) =>
    Array.from({ length: cols }, (_, c) =>
      r === 0 || r === rows ? 0 : hashEdge(seed, r, c, 1)
    )
  );
  const vEdges: number[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols + 1 }, (_, c) =>
      c === 0 || c === cols ? 0 : hashEdge(seed, r, c, 2)
    )
  );

  // Append a smooth jigsaw tab curve from (x0,y0) to (x1,y1)
  const addEdge = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    dir: number
  ): string => {
    if (dir === 0) return `L ${x1.toFixed(1)} ${y1.toFixed(1)}`;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    const ux = dx / len;
    const uy = dy / len;
    // Perpendicular unit vector pointing "outward" to the left of travel vector
    const nx = -uy * dir;
    const ny = ux * dir;

    const tabSize = Math.min(len * 0.21, 26);
    const p = (t: number, n: number) =>
      `${(x0 + dx * t + nx * tabSize * n).toFixed(1)} ${(y0 + dy * t + ny * tabSize * n).toFixed(1)}`;

    return [
      `L ${p(0.36, 0)}`,
      `C ${p(0.41, 0)}, ${p(0.35, 0.86)}, ${p(0.5, 0.86)}`,
      `C ${p(0.65, 0.86)}, ${p(0.59, 0)}, ${p(0.64, 0)}`,
      `L ${x1.toFixed(1)} ${y1.toFixed(1)}`,
    ].join(" ");
  };

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = col * cw;
      const y = row * ch;
      const x2 = x + cw;
      const y2 = y + ch;

      // Top edge (left -> right), Right edge (top -> bottom), Bottom edge (right -> left), Left edge (bottom -> top)
      const topDir = -hEdges[row][col];
      const rightDir = vEdges[row][col + 1];
      const bottomDir = hEdges[row + 1][col];
      const leftDir = -vEdges[row][col];

      const path = [
        `M ${x.toFixed(1)} ${y.toFixed(1)}`,
        addEdge(x, y, x2, y, topDir),
        addEdge(x2, y, x2, y2, rightDir),
        addEdge(x2, y2, x, y2, bottomDir),
        addEdge(x, y2, x, y, leftDir),
        "Z",
      ].join(" ");

      pieces.push({
        col,
        row,
        index: row * cols + col,
        x,
        y,
        w: cw,
        h: ch,
        cx: x + cw / 2,
        cy: y + ch / 2,
        path,
      });
    }
  }

  return pieces;
}
