// Colour bits. A board slot holds a bitmask of these, so mixing is just OR.
//   R=1, G=2, B=4  →  RG=3 (yellow), RB=5 (magenta), GB=6 (cyan), RGB=7 (white)
export const R = 1;
export const G = 2;
export const B = 4;
export const WHITE = 7; // R | G | B — a full slot, cleared on completion

export type ColorBit = 1 | 2 | 4;

// A board cell value:
//   -1  → not a slot (the "empty" squares of the checkerboard)
//    0  → empty slot (an uncoloured socket)
//  1..7 → slot holding a colour mask
export type Cell = number;

export interface SlotPos {
  row: number;
  col: number;
}

// A piece is a set of circles connected diagonally on the board. We describe it
// in "lattice space" (a, b): +a is one step down-right, +b one step down-left.
// cells[0] is the anchor — the circle that sits under the pointer while placing.
export interface Piece {
  id: string;
  color: ColorBit;
  cells: [number, number][];
}
