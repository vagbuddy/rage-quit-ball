import { maskToRgb } from "../game/logic";
import type { Piece } from "../game/types";
import "./PieceTray.css";

interface Props {
  pieces: (Piece | null)[];
  selected: number | null;
  onSelect: (i: number) => void;
}

const STEP = 15; // spacing between adjacent circle centres in the preview
const RADIUS = 9;

// Lay a piece out in preview pixels. On the board, lattice step +a maps to
// (row+1, col+1) and +b to (row+1, col-1); so relative to the anchor a cell at
// (a, b) sits at column (a-b) and row (a+b).
function layout(piece: Piece) {
  const [a0, b0] = piece.cells[0];
  const pts = piece.cells.map(([a, b]) => ({
    col: a - a0 - (b - b0),
    row: a - a0 + (b - b0),
  }));
  const minCol = Math.min(...pts.map((p) => p.col));
  const maxCol = Math.max(...pts.map((p) => p.col));
  const minRow = Math.min(...pts.map((p) => p.row));
  const maxRow = Math.max(...pts.map((p) => p.row));
  return {
    width: (maxCol - minCol) * STEP + RADIUS * 2,
    height: (maxRow - minRow) * STEP + RADIUS * 2,
    circles: pts.map((p) => ({
      x: (p.col - minCol) * STEP + RADIUS,
      y: (p.row - minRow) * STEP + RADIUS,
    })),
  };
}

export default function PieceTray({ pieces, selected, onSelect }: Props) {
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
        const color = maskToRgb(piece.color);
        const { width, height, circles } = layout(piece);
        return (
          <button
            key={piece.id}
            className={`tray-slot${selected === i ? " selected" : ""}`}
            onClick={() => onSelect(i)}
          >
            <div className="preview" style={{ width, height }}>
              {circles.map((c, ci) => (
                <span
                  key={ci}
                  className="preview-circle"
                  style={{
                    left: c.x - RADIUS,
                    top: c.y - RADIUS,
                    width: RADIUS * 2,
                    height: RADIUS * 2,
                    background: `radial-gradient(circle at 35% 30%, rgba(255,255,255,0.5), rgba(255,255,255,0) 45%), ${color}`,
                    boxShadow: `0 0 8px ${color}`,
                  }}
                />
              ))}
            </div>
            <span className="tray-key">{i + 1}</span>
          </button>
        );
      })}
    </div>
  );
}
