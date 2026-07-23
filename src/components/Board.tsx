import { useRef } from "react";
import {
  canPlace,
  GRID_H,
  GRID_W,
  inBounds,
  isSlot,
  maskToRgb,
  maskToRgba,
  targetCells,
} from "../game/logic";
import type { Cell, Piece, SlotPos } from "../game/types";
import "./Board.css";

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
}: Props) {
  const ref = useRef<HTMLDivElement>(null);

  const pad = cell * 0.34;
  const diameter = cell * 1.34;
  const radius = diameter / 2;
  const width = GRID_W * cell + pad * 2;
  const height = GRID_H * cell + pad * 2;

  const centerX = (col: number) => pad + (col + 0.5) * cell;
  const centerY = (row: number) => pad + (row + 0.5) * cell;

  // Find the slot whose centre is closest to a client point.
  const nearestSlot = (clientX: number, clientY: number): SlotPos | null => {
    const rect = ref.current?.getBoundingClientRect();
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

  const handleMove = (e: React.PointerEvent) => {
    if (!selected) return;
    onHover(nearestSlot(e.clientX, e.clientY));
  };

  const handleClick = (e: React.MouseEvent) => {
    const slot = nearestSlot(e.clientX, e.clientY);
    if (slot) onPlace(slot);
  };

  // Ghost preview of the currently selected piece at the hovered slot.
  let ghostCells: SlotPos[] = [];
  let ghostValid = false;
  if (selected && hover) {
    ghostCells = targetCells(selected, hover);
    ghostValid = canPlace(selected, hover, board);
  }
  const ghostColor = selected ? maskToRgb(selected.color) : "";

  const circle = (
    key: string,
    row: number,
    col: number,
    style: React.CSSProperties,
    className = ""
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
    />
  );

  return (
    <div
      ref={ref}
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

      {/* Placement ghost */}
      {ghostCells.map((p, i) =>
        inBounds(p)
          ? circle(
              `g-${i}`,
              p.row,
              p.col,
              {
                background: ghostValid
                  ? maskToRgba(selected!.color, 0.28)
                  : "rgba(255,60,60,0.12)",
                border: `2px dashed ${ghostValid ? ghostColor : "rgba(255,90,90,0.8)"}`,
                boxShadow: ghostValid ? `0 0 ${cell * 0.35}px ${ghostColor}` : "none",
                pointerEvents: "none",
                zIndex: 5,
              },
              "ghost"
            )
          : null
      )}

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
