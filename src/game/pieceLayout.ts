import { hexToPixel } from "./hex";
import type { Piece } from "./types";

export type PieceLayout = {
  width: number;
  height: number;
  radius: number;
  // Anchor circle centre — cells[0] sits under the pointer while placing.
  anchorX: number;
  anchorY: number;
  circles: { x: number; y: number }[];
};

type LayoutScale = {
  rgbStep: number;
  hexSize: number;
  radius: number;
};

// Tray thumbnails use a compact fixed scale; the drag ghost matches the board.
export const TRAY_LAYOUT: LayoutScale = {
  rgbStep: 15,
  hexSize: 15 * 0.72,
  radius: 9,
};

export function boardLayoutScale(cell: number, hex: boolean): LayoutScale {
  return hex
    ? { rgbStep: cell, hexSize: cell / Math.sqrt(3), radius: (cell * 0.92) / 2 }
    : { rgbStep: cell, hexSize: cell, radius: (cell * 1.34) / 2 };
}

// Lay a piece out in preview pixels. On the RGB board, lattice step +a maps to
// (row+1, col+1) and +b to (row+1, col-1); so relative to the anchor a cell at
// (a, b) sits at column (a-b) and row (a+b).
export function layoutPiece(
  piece: Piece,
  hex: boolean,
  scale: LayoutScale
): PieceLayout {
  const pts = hex
    ? piece.cells.map(([q, r]) => {
        const pix = hexToPixel(q, r, scale.hexSize);
        return { col: pix.x, row: pix.y };
      })
    : piece.cells.map(([a, b]) => {
        const [a0, b0] = piece.cells[0];
        return {
          col: a - a0 - (b - b0),
          row: a - a0 + (b - b0),
        };
      });
  const stepX = hex ? 1 : scale.rgbStep;
  const stepY = hex ? 1 : scale.rgbStep;
  const minCol = Math.min(...pts.map((p) => p.col));
  const maxCol = Math.max(...pts.map((p) => p.col));
  const minRow = Math.min(...pts.map((p) => p.row));
  const maxRow = Math.max(...pts.map((p) => p.row));
  const anchor = pts[0];
  return {
    width: (maxCol - minCol) * stepX + scale.radius * 2,
    height: (maxRow - minRow) * stepY + scale.radius * 2,
    radius: scale.radius,
    anchorX: (anchor.col - minCol) * stepX + scale.radius,
    anchorY: (anchor.row - minRow) * stepY + scale.radius,
    circles: pts.map((p) => ({
      x: (p.col - minCol) * stepX + scale.radius,
      y: (p.row - minRow) * stepY + scale.radius,
    })),
  };
}
