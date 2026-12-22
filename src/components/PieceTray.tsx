import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { maskToRgb } from "../game/logic";
import {
  boardLayoutScale,
  layoutPiece,
  TRAY_LAYOUT,
} from "../game/pieceLayout";
import type { Piece } from "../game/types";
import "./PieceTray.css";

interface Props {
  pieces: (Piece | null)[];
  selected: number | null;
  hex?: boolean;
  cell: number;
  disabled?: boolean;
  onSelect: (i: number) => void;
  onDragStart: (i: number) => void;
  onDragHover: (clientX: number, clientY: number) => void;
  onDrop: (clientX: number, clientY: number) => void;
  onDragCancel: () => void;
}

const DRAG_BODY_CLASS = "is-dragging-piece";
const DRAG_THRESHOLD_PX = 5;

function PiecePreview({
  piece,
  hex,
  scale,
}: {
  piece: Piece;
  hex: boolean;
  scale: ReturnType<typeof boardLayoutScale> | typeof TRAY_LAYOUT;
}) {
  const color = maskToRgb(piece.color);
  const { width, height, radius, circles } = layoutPiece(piece, hex, scale);
  return (
    <div className="preview" style={{ width, height }}>
      {circles.map((c, ci) => (
        <span
          key={ci}
          className="preview-circle"
          style={{
            left: c.x - radius,
            top: c.y - radius,
            width: radius * 2,
            height: radius * 2,
            background: `radial-gradient(circle at 35% 30%, rgba(255,255,255,0.5), rgba(255,255,255,0) 45%), ${color}`,
            boxShadow: `0 0 8px ${color}`,
          }}
        />
      ))}
    </div>
  );
}

export default function PieceTray({
  pieces,
  selected,
  hex = false,
  cell,
  disabled = false,
  onSelect,
  onDragStart,
  onDragHover,
  onDrop,
  onDragCancel,
}: Props) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const dragPreviewRef = useRef<HTMLDivElement>(null);
  const pointerPosRef = useRef<{ x: number; y: number } | null>(null);
  const dragIndexRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const dragScale = boardLayoutScale(cell, hex);
  const draggedPiece = dragIndex != null ? pieces[dragIndex] : null;
  const dragLayout = draggedPiece
    ? layoutPiece(draggedPiece, hex, dragScale)
    : null;

  const applyPreviewTransform = useCallback(() => {
    const el = dragPreviewRef.current;
    const pos = pointerPosRef.current;
    const piece = dragIndexRef.current != null ? pieces[dragIndexRef.current] : null;
    if (!el || !pos || !piece) return;
    const layout = layoutPiece(piece, hex, boardLayoutScale(cell, hex));
    el.style.transform = `translate3d(${pos.x - layout.anchorX}px, ${
      pos.y - layout.anchorY
    }px, 0)`;
  }, [pieces, hex, cell]);

  const onPreviewMove = useCallback(
    (x: number, y: number) => {
      pointerPosRef.current = { x, y };
      if (rafRef.current != null) return;
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        applyPreviewTransform();
      });
    },
    [applyPreviewTransform]
  );

  const stopDragVisual = useCallback(() => {
    dragIndexRef.current = null;
    pointerPosRef.current = null;
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setDragIndex(null);
  }, []);

  useLayoutEffect(() => {
    applyPreviewTransform();
  }, [dragIndex, cell, hex, applyPreviewTransform]);

  useEffect(() => {
    if (dragIndex != null) document.body.classList.add(DRAG_BODY_CLASS);
    else document.body.classList.remove(DRAG_BODY_CLASS);
    return () => document.body.classList.remove(DRAG_BODY_CLASS);
  }, [dragIndex]);

  const latestRef = useRef({
    disabled,
    pieces,
    onSelect,
    onDragStart,
    onDragHover,
    onDrop,
    onDragCancel,
    onPreviewMove,
    stopDragVisual,
  });
  latestRef.current = {
    disabled,
    pieces,
    onSelect,
    onDragStart,
    onDragHover,
    onDrop,
    onDragCancel,
    onPreviewMove,
    stopDragVisual,
  };

  const sessionRef = useRef<{
    index: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const listenersRef = useRef<{
    move: (e: PointerEvent) => void;
    up: (e: PointerEvent) => void;
    cancel: () => void;
  } | null>(null);

  const detachPointerListeners = () => {
    const listeners = listenersRef.current;
    if (!listeners) return;
    window.removeEventListener("pointermove", listeners.move);
    window.removeEventListener("pointerup", listeners.up);
    window.removeEventListener("pointercancel", listeners.cancel);
  };

  if (!listenersRef.current) {
    listenersRef.current = {
      move: (e: PointerEvent) => {
        const session = sessionRef.current;
        const api = latestRef.current;
        if (!session) return;
        e.preventDefault();
        if (!session.moved) {
          const dx = e.clientX - session.startX;
          const dy = e.clientY - session.startY;
          if (Math.hypot(dx, dy) <= DRAG_THRESHOLD_PX) return;
          session.moved = true;
          dragIndexRef.current = session.index;
          setDragIndex(session.index);
          api.onDragStart(session.index);
        }
        api.onPreviewMove(e.clientX, e.clientY);
        api.onDragHover(e.clientX, e.clientY);
      },
      up: (e: PointerEvent) => {
        const session = sessionRef.current;
        const api = latestRef.current;
        e.preventDefault();
        detachPointerListeners();
        sessionRef.current = null;
        if (!session) return;
        if (!session.moved) {
          api.onSelect(session.index);
          return;
        }
        api.stopDragVisual();
        api.onDrop(e.clientX, e.clientY);
      },
      cancel: () => {
        const api = latestRef.current;
        const session = sessionRef.current;
        detachPointerListeners();
        sessionRef.current = null;
        if (session?.moved) {
          api.stopDragVisual();
          api.onDragCancel();
        }
      },
    };
  }

  useEffect(() => {
    return () => detachPointerListeners();
    // Listeners stay stable for the lifetime of this tray.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePointerDown = (index: number, e: React.PointerEvent) => {
    if (disabled || !pieces[index]) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;
    e.preventDefault();
    sessionRef.current = {
      index,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
    };
    detachPointerListeners();
    const listeners = listenersRef.current;
    if (!listeners) return;
    window.addEventListener("pointermove", listeners.move, { passive: false });
    window.addEventListener("pointerup", listeners.up);
    window.addEventListener("pointercancel", listeners.cancel);
  };

  return (
    <div className="tray">
      {pieces.map((piece, i) => {
        if (!piece) {
          return (
            <div className="tray-slot used" key={i}>
              <span className="used-mark">✓</span>
            </div>
          );
        }
        return (
          <button
            key={piece.id}
            type="button"
            className={`tray-slot${selected === i ? " selected" : ""}${
              dragIndex === i ? " dragging" : ""
            }`}
            onPointerDown={(e) => handlePointerDown(i, e)}
            onClick={(e) => {
              // Pointer flow already selected or dropped; keep keyboard clicks.
              if (e.detail !== 0) e.preventDefault();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                if (!disabled) onSelect(i);
              }
            }}
          >
            <PiecePreview piece={piece} hex={hex} scale={TRAY_LAYOUT} />
            <span className="tray-key">{i + 1}</span>
          </button>
        );
      })}
      {draggedPiece && dragLayout && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={dragPreviewRef}
              className="drag-preview"
              style={{
                width: dragLayout.width,
                height: dragLayout.height,
              }}
            >
              <PiecePreview piece={draggedPiece} hex={hex} scale={dragScale} />
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
