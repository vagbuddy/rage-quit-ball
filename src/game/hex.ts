import type { Piece, SlotPos } from "./types";

// Radius-4 hexagon: 61 cells, close to the RGB checkerboard slot count.
export const HEX_RADIUS = 4;

export const HEX_DIRS: [number, number][] = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
];

export type HexBoard = Record<string, number>;

export const hexKey = (q: number, r: number): string => `${q},${r}`;

export const hexPos = (q: number, r: number): SlotPos => ({ row: r, col: q });

export const posKey = (p: SlotPos): string => hexKey(p.col, p.row);

export function hexCells(radius = HEX_RADIUS): SlotPos[] {
  const cells: SlotPos[] = [];
  for (let q = -radius; q <= radius; q++) {
    const r1 = Math.max(-radius, -q - radius);
    const r2 = Math.min(radius, -q + radius);
    for (let r = r1; r <= r2; r++) cells.push(hexPos(q, r));
  }
  return cells;
}

export const HEX_SLOTS = hexCells();
const HEX_SLOT_SET = new Set(HEX_SLOTS.map(posKey));

export const isHexSlot = (p: SlotPos): boolean => HEX_SLOT_SET.has(posKey(p));

export function createHexBoard(): HexBoard {
  const board: HexBoard = {};
  for (const slot of HEX_SLOTS) board[posKey(slot)] = 0;
  return board;
}

export function hexNeighbors(p: SlotPos): SlotPos[] {
  return HEX_DIRS.map(([dq, dr]) => hexPos(p.col + dq, p.row + dr)).filter(
    isHexSlot
  );
}

// Pointy-top axial layout. `size` is the centre-to-vertex radius.
export function hexToPixel(
  q: number,
  r: number,
  size: number
): { x: number; y: number } {
  return {
    x: size * Math.sqrt(3) * (q + r / 2),
    y: size * 1.5 * r,
  };
}

export function hexBoardSize(size: number, pad: number) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const slot of HEX_SLOTS) {
    const { x, y } = hexToPixel(slot.col, slot.row, size);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  return {
    width: maxX - minX + pad * 2,
    height: maxY - minY + pad * 2,
    originX: pad - minX,
    originY: pad - minY,
  };
}

export function rotateHex(
  cells: [number, number][],
  times: number
): [number, number][] {
  let out = cells.map(([q, r]) => [q, r] as [number, number]);
  const steps = ((times % 6) + 6) % 6;
  for (let t = 0; t < steps; t++) {
    // 60° clockwise in axial space: (q, r) → (-r, q+r)
    out = out.map(([q, r]) => [-r, q + r] as [number, number]);
  }
  return out;
}

export function normalizeHex(cells: [number, number][]): [number, number][] {
  const minQ = Math.min(...cells.map((c) => c[0]));
  const minR = Math.min(...cells.map((c) => c[1]));
  const shifted = cells.map(
    ([q, r]) => [q - minQ, r - minR] as [number, number]
  );
  shifted.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  return shifted;
}

export function hexTargetCells(piece: Piece, anchor: SlotPos): SlotPos[] {
  const [aq, ar] = piece.cells[0];
  return piece.cells.map(([q, r]) =>
    hexPos(anchor.col + (q - aq), anchor.row + (r - ar))
  );
}

export function canPlaceHex(
  piece: Piece,
  anchor: SlotPos,
  board: HexBoard
): boolean {
  return hexTargetCells(piece, anchor).every((p) => {
    if (!isHexSlot(p)) return false;
    return (board[posKey(p)] ?? -1) === 0;
  });
}

// Complete hex tiles are a centre plus its six neighbours. Edge/corner cells
// never form a 3x3-style square, so board corners do not vanish immediately.
export function hexTiles(): SlotPos[][] {
  const tiles: SlotPos[][] = [];
  for (const center of HEX_SLOTS) {
    const ring = HEX_DIRS.map(([dq, dr]) =>
      hexPos(center.col + dq, center.row + dr)
    );
    if (ring.every(isHexSlot)) tiles.push([center, ...ring]);
  }
  return tiles;
}

const HEX_TILES = hexTiles();

function linesAlong(dq: number, dr: number): SlotPos[][] {
  const lines: SlotPos[][] = [];
  for (const start of HEX_SLOTS) {
    const prev = hexPos(start.col - dq, start.row - dr);
    if (isHexSlot(prev)) continue;
    const line: SlotPos[] = [];
    let q = start.col;
    let r = start.row;
    while (isHexSlot(hexPos(q, r))) {
      line.push(hexPos(q, r));
      q += dq;
      r += dr;
    }
    if (line.length >= 3) lines.push(line);
  }
  return lines;
}

const HEX_LINES: SlotPos[][] = [
  ...linesAlong(1, 0),
  ...linesAlong(0, 1),
  ...linesAlong(1, -1),
];

const isFilled = (board: HexBoard, p: SlotPos) => (board[posKey(p)] ?? 0) > 0;

// A group clears as mono only when every cell shares the same non-empty colour.
const isMonoGroup = (board: HexBoard, cells: SlotPos[]) => {
  const color = board[posKey(cells[0])] ?? 0;
  return color > 0 && cells.every((p) => (board[posKey(p)] ?? 0) === color);
};

export interface HexClearOptions {
  monoFlowers?: boolean;
  monoLines?: boolean;
}

export interface HexClearInspection {
  lines: SlotPos[][];
  tiles: SlotPos[][];
  cleared: SlotPos[];
  clearTypes: number;
}

export function inspectHexClears(
  board: HexBoard,
  options: HexClearOptions = {}
): HexClearInspection {
  const lines = HEX_LINES.filter((line) =>
    options.monoLines
      ? isMonoGroup(board, line)
      : line.every((p) => isFilled(board, p))
  );
  const tiles = HEX_TILES.filter((tile) =>
    options.monoFlowers
      ? isMonoGroup(board, tile)
      : tile.every((p) => isFilled(board, p))
  );
  const clearedMap = new Map<string, SlotPos>();
  for (const group of [...lines, ...tiles]) {
    for (const p of group) clearedMap.set(posKey(p), p);
  }
  let clearTypes = 0;
  if (lines.length > 0) clearTypes++;
  if (tiles.length > 0) clearTypes++;
  return {
    lines,
    tiles,
    cleared: [...clearedMap.values()],
    clearTypes,
  };
}

export interface HexPlaceResult {
  board: HexBoard;
  placed: SlotPos[];
  cleared: SlotPos[];
  clearTypes: number;
  lineCount: number;
  flowerCount: number;
}

export function placeHexPiece(
  piece: Piece,
  anchor: SlotPos,
  board: HexBoard,
  options: HexClearOptions = {}
): HexPlaceResult {
  const next: HexBoard = { ...board };
  const placed = hexTargetCells(piece, anchor);
  for (const p of placed) next[posKey(p)] = piece.color;
  const inspection = inspectHexClears(next, options);
  for (const p of inspection.cleared) next[posKey(p)] = 0;
  return {
    board: next,
    placed,
    cleared: inspection.cleared,
    clearTypes: inspection.clearTypes,
    lineCount: inspection.lines.length,
    flowerCount: inspection.tiles.length,
  };
}

export interface HexPreviewCell {
  pos: SlotPos;
  resultMask: number;
  willClear: boolean;
}

export function previewHexPlacement(
  piece: Piece,
  anchor: SlotPos,
  board: HexBoard,
  options: HexClearOptions = {}
): { cells: HexPreviewCell[]; cleared: SlotPos[] } | null {
  if (!canPlaceHex(piece, anchor, board)) return null;
  const placed = hexTargetCells(piece, anchor);
  const simulated: HexBoard = { ...board };
  for (const p of placed) simulated[posKey(p)] = piece.color;
  // Include every cell of a completed line or 7-ball flower, not just the
  // newly placed ghosts — otherwise a flower clear is almost invisible.
  const cleared = inspectHexClears(simulated, options).cleared;
  const clearKeys = new Set(cleared.map(posKey));
  return {
    cells: placed.map((pos) => ({
      pos,
      resultMask: piece.color,
      willClear: clearKeys.has(posKey(pos)),
    })),
    cleared,
  };
}

export function hasAnyHexMove(
  pieces: (Piece | null)[],
  board: HexBoard
): boolean {
  for (const piece of pieces) {
    if (!piece) continue;
    for (const slot of HEX_SLOTS) {
      if (canPlaceHex(piece, slot, board)) return true;
    }
  }
  return false;
}

export function isHexBoardEmpty(board: HexBoard): boolean {
  return HEX_SLOTS.every((p) => (board[posKey(p)] ?? 0) === 0);
}
