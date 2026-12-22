import { useImperativeHandle, useRef, type Ref } from "react";
import {
  HEX_SLOTS,
  hexBoardSize,
  hexTargetCells,
  hexToPixel,
  isHexSlot,
  posKey,
  previewHexPlacement,
  type HexBoard as HexBoardState,
} from "../game/hex";
import { maskToRgb, maskToRgba } from "../game/logic";
import type { Piece, SlotPos } from "../game/types";
import { clientInsideRect, type BoardHandle } from "./boardHandle";
import "./Board.css";
import "./HexBoard.css";

interface Fx {
  cells: SlotPos[];
  key: number;
}

interface Props {
  board: HexBoardState;
  cell: number;
  selected: Piece | null;
  hover: SlotPos | null;
  clearing: Fx;
  placedFx: Fx;
  monoFlowers?: boolean;
  monoLines?: boolean;
  onHover: (p: SlotPos | null) => void;
  onPlace: (p: SlotPos) => void;
  ref?: Ref<BoardHandle>;
}

const clearPreviewStyle = (cell: number): React.CSSProperties => ({
  background:
    "radial-gradient(circle at 35% 30%, #ffffff, rgba(255,255,255,0.82) 55%, rgba(255,255,255,0.45))",
  border: "2px solid rgba(255,255,255,0.95)",
  boxShadow: `0 0 ${cell * 0.55}px rgba(255,255,255,0.85)`,
  pointerEvents: "none",
  zIndex: 5,
});

export default function HexBoard({
  board,
  cell,
  selected,
  hover,
  clearing,
  placedFx,
  monoFlowers = false,
  monoLines = false,
  onHover,
  onPlace,
  ref,
}: Props) {
  const boardRef = useRef<HTMLDivElement>(null);
  // Pointy-top spacing: neighbour distance equals `cell`.
  const size = cell / Math.sqrt(3);
  const pad = cell * 0.7;
  const { width, height, originX, originY } = hexBoardSize(size, pad);
  const diameter = cell * 0.92;
  const radius = diameter / 2;

  const centerOf = (p: SlotPos) => {
    const pix = hexToPixel(p.col, p.row, size);
    return { x: originX + pix.x, y: originY + pix.y };
  };

  const nearestSlot = (clientX: number, clientY: number): SlotPos | null => {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    let best: SlotPos | null = null;
    let bestD = Infinity;
    for (const slot of HEX_SLOTS) {
      const c = centerOf(slot);
      const dx = x - c.x;
      const dy = y - c.y;
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = slot;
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

  const preview =
    selected && hover
      ? previewHexPlacement(selected, hover, board, { monoFlowers, monoLines })
      : null;
  const ghostCells =
    selected && hover ? hexTargetCells(selected, hover) : [];
  const ghostValid = preview !== null;
  const previewByKey = new Map(
    (preview?.cells ?? []).map((c) => [posKey(c.pos), c])
  );
  const ghostKeys = new Set(
    ghostCells.filter(isHexSlot).map((p) => posKey(p))
  );
  const previewClears = preview?.cleared ?? [];

  const circle = (
    key: string,
    p: SlotPos,
    style: React.CSSProperties,
    className = ""
  ) => {
    const c = centerOf(p);
    return (
      <div
        key={key}
        className={className}
        style={{
          position: "absolute",
          left: c.x - radius,
          top: c.y - radius,
          width: diameter,
          height: diameter,
          borderRadius: "50%",
          ...style,
        }}
      />
    );
  };

  return (
    <div
      ref={boardRef}
      className="board hex-board"
      style={{ width, height }}
      onPointerMove={(e) => {
        if (!selected) return;
        onHover(nearestSlot(e.clientX, e.clientY));
      }}
      onPointerLeave={() => onHover(null)}
      onClick={(e) => {
        const slot = nearestSlot(e.clientX, e.clientY);
        if (slot) onPlace(slot);
      }}
    >
      {HEX_SLOTS.map((slot) => {
        const mask = board[posKey(slot)] ?? 0;
        if (mask === 0) {
          return circle(`s-${posKey(slot)}`, slot, {}, "socket");
        }
        const color = maskToRgb(mask);
        return circle(
          `s-${posKey(slot)}`,
          slot,
          {
            background: `radial-gradient(circle at 35% 30%, rgba(255,255,255,0.5), rgba(255,255,255,0) 45%), ${color}`,
            boxShadow: `0 0 ${cell * 0.5}px ${color}, inset 0 0 ${cell * 0.3}px rgba(255,255,255,0.28)`,
            border: "1px solid rgba(255,255,255,0.22)",
          }
        );
      })}

      {ghostCells.map((p, i) => {
        if (!isHexSlot(p)) return null;
        if (!ghostValid) {
          return circle(
            `g-${i}`,
            p,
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
        const cellPreview = previewByKey.get(posKey(p));
        const willClear = cellPreview?.willClear ?? false;
        const resultMask = cellPreview?.resultMask ?? selected!.color;
        const resultColor = maskToRgb(resultMask);
        if (willClear) {
          return circle(`g-${i}`, p, clearPreviewStyle(cell), "ghost ghost-clear");
        }
        return circle(
          `g-${i}`,
          p,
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

      {/* Already filled balls that belong to a clearing line or flower. */}
      {previewClears.map((p, i) => {
        if (ghostKeys.has(posKey(p))) return null;
        return circle(`pc-${i}`, p, clearPreviewStyle(cell), "ghost ghost-clear");
      })}

      {placedFx.cells.map((p, i) =>
        circle(
          `pf-${placedFx.key}-${i}`,
          p,
          {
            border: "2px solid rgba(255,255,255,0.85)",
            pointerEvents: "none",
            zIndex: 6,
          },
          "fx-pop"
        )
      )}

      {clearing.cells.map((p, i) =>
        circle(
          `cf-${clearing.key}-${i}`,
          p,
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
