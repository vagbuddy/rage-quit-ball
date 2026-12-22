import { useImperativeHandle, useRef, type ReactNode, type Ref } from "react";
import {
  GRID_H,
  GRID_W,
  inBounds,
  isSlot,
  maskToRgb,
  maskToRgba,
  previewPlacement,
  targetCells,
} from "../game/logic";
import type { Cell, Piece, SlotPos } from "../game/types";
import { WHITE } from "../game/types";
import { clientInsideRect, type BoardHandle } from "./boardHandle";
import "./Board.css";

const LAVA_COLORS = ["#ff3b5c", "#23d160", "#4d7dff"] as const;

/** Stable 0..1 from slot coords so a held hover does not reshuffle the blobs. */
const slotUnit = (row: number, col: number, salt: number): number => {
  let h =
    Math.imul(row + 1, 374761393) ^
    Math.imul(col + 1, 668265263) ^
    Math.imul(salt, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Per-slot lava-lamp palette, blob sizes, and desynced drift. */
const lavaLampStyle = (row: number, col: number): React.CSSProperties => {
  const u = (salt: number) => slotUnit(row, col, salt);
  const colors = [...LAVA_COLORS];
  for (let i = colors.length - 1; i > 0; i--) {
    const j = Math.floor(u(20 + i) * (i + 1));
    [colors[i], colors[j]] = [colors[j], colors[i]];
  }
  return {
    "--lava-a-c": colors[0],
    "--lava-b-c": colors[1],
    "--lava-c-c": colors[2],
    "--lava-a-s": `${64 + u(4) * 22}%`,
    "--lava-b-s": `${46 + u(5) * 22}%`,
    "--lava-c-s": `${34 + u(6) * 20}%`,
    "--lava-a-x": `${-6 + u(7) * 22}%`,
    "--lava-a-y": `${-4 + u(8) * 24}%`,
    "--lava-b-x": `${22 + u(9) * 28}%`,
    "--lava-b-y": `${18 + u(10) * 28}%`,
    "--lava-c-x": `${8 + u(11) * 32}%`,
    "--lava-c-y": `${28 + u(12) * 30}%`,
    "--lava-a-dur": `${11 + u(13) * 5}s`,
    "--lava-b-dur": `${12 + u(14) * 6}s`,
    "--lava-c-dur": `${10 + u(15) * 6}s`,
    "--lava-a-delay": `${-u(16) * 10}s`,
    "--lava-b-delay": `${-u(17) * 12}s`,
    "--lava-c-delay": `${-u(18) * 11}s`,
    animationDelay: `${-u(19) * 0.9}s`,
  } as React.CSSProperties;
};

const LavaBlobs = () => (
  <>
    <span className="lava-blob lava-a" />
    <span className="lava-blob lava-b" />
    <span className="lava-blob lava-c" />
  </>
);

interface Fx {
  cells: SlotPos[];
  key: number;
}

interface Props {
  board: Cell[][];
  cell: number;
  selected: Piece | null;
  hover: SlotPos | null;
  clearing: Fx;
  placedFx: Fx;
  onHover: (p: SlotPos | null) => void;
  onPlace: (p: SlotPos) => void;
  ref?: Ref<BoardHandle>;
}

export default function Board({
  board,
  cell,
  selected,
  hover,
  clearing,
  placedFx,
  onHover,
  onPlace,
  ref,
}: Props) {
  const boardRef = useRef<HTMLDivElement>(null);

  const pad = cell * 0.34;
  const diameter = cell * 1.34;
  const radius = diameter / 2;
  const width = GRID_W * cell + pad * 2;
  const height = GRID_H * cell + pad * 2;

  const centerX = (col: number) => pad + (col + 0.5) * cell;
  const centerY = (row: number) => pad + (row + 0.5) * cell;

  // Find the slot whose centre is closest to a client point.
  const nearestSlot = (clientX: number, clientY: number): SlotPos | null => {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    let best: SlotPos | null = null;
    let bestD = Infinity;
    for (let r = 0; r < GRID_H; r++) {
      for (let c = 0; c < GRID_W; c++) {
        if (!isSlot(r, c)) continue;
        const dx = x - centerX(c);
        const dy = y - centerY(r);
        const d = dx * dx + dy * dy;
        if (d < bestD) {
          bestD = d;
          best = { row: r, col: c };
        }
      }
    }
    return best;
  };

  useImperativeHandle(ref, () => ({
    containsClient: (clientX, clientY) =>
      clientInsideRect(
        boardRef.current?.getBoundingClientRect(),
        clientX,
        clientY
      ),
    slotFromClient: (clientX, clientY) => nearestSlot(clientX, clientY),
  }));

  const handleMove = (e: React.PointerEvent) => {
    if (!selected) return;
    onHover(nearestSlot(e.clientX, e.clientY));
  };

  const handleClick = (e: React.MouseEvent) => {
    const slot = nearestSlot(e.clientX, e.clientY);
    if (slot) onPlace(slot);
  };

  // Ghost preview of the currently selected piece at the hovered slot.
  // Valid placements show the colour *after* mixing, including clears.
  const preview =
    selected && hover ? previewPlacement(selected, hover, board) : null;
  const ghostCells = selected && hover ? targetCells(selected, hover) : [];
  const ghostValid = preview !== null;
  const previewByKey = new Map(
    (preview?.cells ?? []).map((c) => [`${c.pos.row}-${c.pos.col}`, c])
  );

  const circle = (
    key: string,
    row: number,
    col: number,
    style: React.CSSProperties,
    className = "",
    children?: ReactNode
  ) => (
    <div
      key={key}
      className={className}
      style={{
        position: "absolute",
        left: centerX(col) - radius,
        top: centerY(row) - radius,
        width: diameter,
        height: diameter,
        borderRadius: "50%",
        ...style,
      }}
    >
      {children}
    </div>
  );

  return (
    <div
      ref={boardRef}
      className="board"
      style={{ width, height }}
      onPointerMove={handleMove}
      onPointerLeave={() => onHover(null)}
      onClick={handleClick}
    >
      {/* Slots */}
      {board.map((rowArr, r) =>
        rowArr.map((mask, c) => {
          if (mask === -1) return null;
          if (mask === 0) {
            return circle(`s-${r}-${c}`, r, c, {}, "socket");
          }
          const color = maskToRgb(mask);
          return circle(`s-${r}-${c}`, r, c, {
            background: `radial-gradient(circle at 35% 30%, rgba(255,255,255,0.5), rgba(255,255,255,0) 45%), ${color}`,
            boxShadow: `0 0 ${cell * 0.5}px ${color}, inset 0 0 ${cell * 0.3}px rgba(255,255,255,0.28)`,
            border: "1px solid rgba(255,255,255,0.22)",
          });
        })
      )}

      {/* Placement ghost: mixed result colour, or a rainbow liquid clear marker. */}
      {ghostCells.map((p, i) => {
        if (!inBounds(p)) return null;
        if (!ghostValid) {
          return circle(
            `g-${i}`,
            p.row,
            p.col,
            {
              background: "rgba(255,60,60,0.12)",
              border: "2px dashed rgba(255,90,90,0.8)",
              boxShadow: "none",
              pointerEvents: "none",
              zIndex: 5,
            },
            "ghost"
          );
        }

        const cellPreview = previewByKey.get(`${p.row}-${p.col}`);
        const resultMask = cellPreview?.resultMask ?? selected!.color;
        const willClear = cellPreview?.willClear ?? resultMask === WHITE;
        const resultColor = maskToRgb(resultMask);

        if (willClear) {
          return circle(
            `g-${i}`,
            p.row,
            p.col,
            {
              ...lavaLampStyle(p.row, p.col),
              pointerEvents: "none",
              zIndex: 5,
            },
            "ghost ghost-clear-rgb",
            <LavaBlobs />
          );
        }

        return circle(
          `g-${i}`,
          p.row,
          p.col,
          {
            background: `radial-gradient(circle at 35% 30%, rgba(255,255,255,0.35), rgba(255,255,255,0) 45%), ${maskToRgba(resultMask, 0.55)}`,
            border: "2px dashed rgba(255,255,255,0.92)",
            boxShadow: `0 0 ${cell * 0.4}px ${resultColor}`,
            pointerEvents: "none",
            zIndex: 5,
          },
          "ghost"
        );
      })}

      {/* Just-placed pop */}
      {placedFx.cells.map((p, i) =>
        circle(
          `pf-${placedFx.key}-${i}`,
          p.row,
          p.col,
          {
            border: "2px solid rgba(255,255,255,0.85)",
            pointerEvents: "none",
            zIndex: 6,
          },
          "fx-pop"
        )
      )}

      {/* Clear flash */}
      {clearing.cells.map((p, i) =>
        circle(
          `cf-${clearing.key}-${i}`,
          p.row,
          p.col,
          {
            background:
              "radial-gradient(circle, #ffffff 0%, rgba(255,255,255,0.6) 45%, rgba(255,255,255,0) 70%)",
            pointerEvents: "none",
            zIndex: 7,
          },
          "fx-clear"
        )
      )}
    </div>
  );
}
