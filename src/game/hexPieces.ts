import { B, G, R, type ColorBit, type Piece } from "./types";
import { normalizeHex, rotateHex } from "./hex";

// Polyhexes of size 1..4, analogous to the RGB diagonal tetromino-like sets.
const BASE_SHAPES: [number, number][][] = [
  [[0, 0]],
  [
    [0, 0],
    [1, 0],
  ],
  [
    [0, 0],
    [1, 0],
    [2, 0],
  ],
  [
    [0, 0],
    [1, 0],
    [1, -1],
  ],
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
  ],
  [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ],
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [1, -1],
  ],
  [
    [0, 0],
    [1, 0],
    [1, -1],
    [2, -1],
  ],
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [2, -1],
  ],
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [0, 1],
  ],
];

const COLORS: ColorBit[] = [R, G, B];
const SHAPE_WEIGHTS = [1, 2, 3, 3, 2, 3, 3, 3, 3, 3];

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

export function randomHexPiece(rand: () => number = Math.random): Piece {
  const shape = pickWeighted(rand);
  const cells = normalizeHex(rotateHex(shape, Math.floor(rand() * 6)));
  const color = COLORS[Math.floor(rand() * COLORS.length)];
  return { id: `h${counter++}`, color, cells };
}

export function randomHexPieces(
  n: number,
  rand: () => number = Math.random
): Piece[] {
  return Array.from({ length: n }, () => randomHexPiece(rand));
}
