import { ColorBit, Piece, R, G, B } from "./types";

// Base shapes, described in the diagonal lattice (a, b). Sizes 1..4 — like
// tetrominoes, but every connection is a diagonal step on the actual board.
const BASE_SHAPES: [number, number][][] = [
  // 1 — single dot
  [[0, 0]],
  // 2 — domino
  [[0, 0], [1, 0]],
  // 3 — line
  [[0, 0], [1, 0], [2, 0]],
  // 3 — corner (L)
  [[0, 0], [1, 0], [1, 1]],
  // 4 — I
  [[0, 0], [1, 0], [2, 0], [3, 0]],
  // 4 — O (a rhombus of four circles)
  [[0, 0], [1, 0], [0, 1], [1, 1]],
  // 4 — T
  [[0, 0], [1, 0], [2, 0], [1, 1]],
  // 4 — S
  [[0, 0], [1, 0], [1, 1], [2, 1]],
  // 4 — Z
  [[0, 1], [1, 1], [1, 0], [2, 0]],
  // 4 — L
  [[0, 0], [1, 0], [2, 0], [2, 1]],
  // 4 — J
  [[0, 0], [1, 0], [2, 0], [0, 1]],
];

const COLORS: ColorBit[] = [R, G, B];

// Weighted pick: smaller pieces are handy but a little dull, so favour the
// medium/large shapes slightly.
const SHAPE_WEIGHTS = [1, 2, 3, 3, 2, 3, 3, 3, 3, 3, 3];

function rotate(cells: [number, number][], times: number): [number, number][] {
  let out = cells.map(([a, b]) => [a, b] as [number, number]);
  for (let t = 0; t < times; t++) {
    // 90° rotation in lattice space: (a, b) → (b, -a)
    out = out.map(([a, b]) => [b, -a] as [number, number]);
  }
  return out;
}

// Shift so the minimum a and b are 0, then sort so cells[0] is a stable anchor.
function normalize(cells: [number, number][]): [number, number][] {
  const minA = Math.min(...cells.map((c) => c[0]));
  const minB = Math.min(...cells.map((c) => c[1]));
  const shifted = cells.map(
    ([a, b]) => [a - minA, b - minB] as [number, number]
  );
  shifted.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  return shifted;
}

let counter = 0;

function pickWeighted(rand: () => number): [number, number][] {
  const total = SHAPE_WEIGHTS.reduce((a, b) => a + b, 0);
  let roll = rand() * total;
  for (let i = 0; i < BASE_SHAPES.length; i++) {
    roll -= SHAPE_WEIGHTS[i];
    if (roll < 0) return BASE_SHAPES[i];
  }
  return BASE_SHAPES[0];
}

export function randomPiece(rand: () => number = Math.random): Piece {
  const shape = pickWeighted(rand);
  const cells = normalize(rotate(shape, Math.floor(rand() * 4)));
  const color = COLORS[Math.floor(rand() * COLORS.length)];
  return { id: `p${counter++}`, color, cells };
}

export function randomPieces(n: number, rand: () => number = Math.random): Piece[] {
  return Array.from({ length: n }, () => randomPiece(rand));
}
