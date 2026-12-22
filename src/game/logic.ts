import { Cell, Piece, SlotPos, WHITE } from "./types";

export const GRID_W = 9;
export const GRID_H = 9;
export const PIECE_COUNT = 3;

// The checkerboard: circles live on cells where (row + col) is even.
export const isSlot = (row: number, col: number): boolean =>
  (row + col) % 2 === 0;

export function createBoard(): Cell[][] {
  const board: Cell[][] = [];
  for (let r = 0; r < GRID_H; r++) {
    const row: Cell[] = [];
    for (let c = 0; c < GRID_W; c++) row.push(isSlot(r, c) ? 0 : -1);
    board.push(row);
  }
  return board;
}

export const inBounds = (p: SlotPos): boolean =>
  p.row >= 0 && p.row < GRID_H && p.col >= 0 && p.col < GRID_W;

// Map a piece onto the board given the slot its anchor should sit on.
// Lattice step +a → (row+1, col+1); +b → (row+1, col-1). This keeps every
// mapped cell on the checkerboard automatically (parity is preserved).
export function targetCells(piece: Piece, anchor: SlotPos): SlotPos[] {
  const [aa, ab] = piece.cells[0];
  return piece.cells.map(([a, b]) => {
    const da = a - aa;
    const db = b - ab;
    return { row: anchor.row + da + db, col: anchor.col + da - db };
  });
}

// A placement is legal only if every circle lands on a real slot that does not
// already contain the piece's colour — you can only stack *different* colours.
export function canPlace(piece: Piece, anchor: SlotPos, board: Cell[][]): boolean {
  return targetCells(piece, anchor).every(
    (p) =>
      inBounds(p) &&
      board[p.row][p.col] !== -1 &&
      (board[p.row][p.col] & piece.color) === 0
  );
}

export interface PlaceResult {
  board: Cell[][];
  placed: SlotPos[];
  cleared: SlotPos[];
}

export interface PreviewCell {
  pos: SlotPos;
  // Colour mask the slot would hold after this placement (WHITE if it clears).
  resultMask: number;
  willClear: boolean;
}

export interface PlacementPreview {
  cells: PreviewCell[];
}

// Simulate a legal placement and report the mixed colour of every covered slot.
// Returns null when the piece cannot be placed at this anchor.
export function previewPlacement(
  piece: Piece,
  anchor: SlotPos,
  board: Cell[][]
): PlacementPreview | null {
  if (!canPlace(piece, anchor, board)) return null;

  const cells = targetCells(piece, anchor).map((pos) => {
    const resultMask = board[pos.row][pos.col] | piece.color;
    return {
      pos,
      resultMask,
      willClear: resultMask === WHITE,
    };
  });

  return { cells };
}

export function placePiece(
  piece: Piece,
  anchor: SlotPos,
  board: Cell[][]
): PlaceResult {
  const next = board.map((row) => row.slice());
  const placed = targetCells(piece, anchor);
  const cleared: SlotPos[] = [];

  placed.forEach((p) => {
    next[p.row][p.col] |= piece.color;
    if (next[p.row][p.col] === WHITE) cleared.push(p);
  });
  // A completed (white) circle is cleared back to an empty socket.
  cleared.forEach((p) => (next[p.row][p.col] = 0));

  return { board: next, placed, cleared };
}

// Game is over when no available piece fits anywhere on the board.
export function hasAnyMove(pieces: (Piece | null)[], board: Cell[][]): boolean {
  for (const piece of pieces) {
    if (!piece) continue;
    for (let r = 0; r < GRID_H; r++) {
      for (let c = 0; c < GRID_W; c++) {
        if (isSlot(r, c) && canPlace(piece, { row: r, col: c }, board))
          return true;
      }
    }
  }
  return false;
}

// --- Colour rendering -------------------------------------------------------

function channels(mask: number) {
  return {
    r: mask & 1 ? 255 : 0,
    g: mask & 2 ? 255 : 0,
    b: mask & 4 ? 255 : 0,
  };
}

export function maskToRgb(mask: number): string {
  const { r, g, b } = channels(mask);
  return `rgb(${r}, ${g}, ${b})`;
}

export function maskToRgba(mask: number, alpha: number): string {
  const { r, g, b } = channels(mask);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
