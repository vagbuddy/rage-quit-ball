import { useCallback, useEffect, useRef, useState } from "react";
import Board from "./Board";
import PieceTray from "./PieceTray";
import { PieceGlyph } from "./PieceGlyph";
import {
  canPlace,
  createBoard,
  GRID_W,
  hasAnyMove,
  PIECE_COUNT,
  placePiece,
} from "../game/logic";
import { randomPieces } from "../game/pieces";
import type { Cell, Piece, SlotPos } from "../game/types";
import { R, G, B } from "../game/types";
import "./Game.css";

const BEST_KEY = "rgbtronix.best";

interface Fx {
  cells: SlotPos[];
  key: number;
}

const samePos = (a: SlotPos, b: SlotPos) => a.row === b.row && a.col === b.col;

export default function Game() {
  const [board, setBoard] = useState<Cell[][]>(() => createBoard());
  const [pieces, setPieces] = useState<(Piece | null)[]>(() =>
    randomPieces(PIECE_COUNT)
  );
  const [selected, setSelected] = useState<number | null>(null);
  const [hover, setHover] = useState<SlotPos | null>(null);
  const [score, setScore] = useState(0);
  const [clears, setClears] = useState(0);
  const [best, setBest] = useState<number>(() =>
    Number(localStorage.getItem(BEST_KEY) || 0)
  );
  const [gameOver, setGameOver] = useState(false);

  const [clearing, setClearing] = useState<Fx>({ cells: [], key: 0 });
  const [placedFx, setPlacedFx] = useState<Fx>({ cells: [], key: 0 });
  const fxKey = useRef(0);

  // Responsive cell size derived from the available width.
  const wrapRef = useRef<HTMLDivElement>(null);
  const [cell, setCell] = useState(46);
  useEffect(() => {
    const update = () => {
      const w = wrapRef.current?.clientWidth || window.innerWidth;
      const avail = Math.min(520, Math.max(240, w - 4));
      // GRID_W columns + padding worth ~0.56 of a cell on each pair of edges.
      setCell(Math.max(20, Math.floor(avail / (GRID_W + 0.56))));
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // Keep the best score in sync (and persisted).
  useEffect(() => {
    setBest((b) => {
      if (score > b) {
        localStorage.setItem(BEST_KEY, String(score));
        return score;
      }
      return b;
    });
  }, [score]);

  const selectedPiece = selected != null ? pieces[selected] : null;

  const restart = useCallback(() => {
    setBoard(createBoard());
    setPieces(randomPieces(PIECE_COUNT));
    setSelected(null);
    setHover(null);
    setScore(0);
    setClears(0);
    setGameOver(false);
    setClearing({ cells: [], key: 0 });
    setPlacedFx({ cells: [], key: 0 });
  }, []);

  const onSelectPiece = useCallback(
    (i: number) => {
      if (!pieces[i]) return;
      setSelected((prev) => (prev === i ? null : i));
    },
    [pieces]
  );

  const doPlace = useCallback(
    (anchor: SlotPos) => {
      if (gameOver || selected == null) return;
      const piece = pieces[selected];
      if (!piece || !canPlace(piece, anchor, board)) return;

      const res = placePiece(piece, anchor, board);
      const key = ++fxKey.current;

      const placeScore = res.placed.length;
      const clearedN = res.cleared.length;
      // Clearing several circles at once is worth a superlinear bonus.
      const clearScore = clearedN > 0 ? clearedN * clearedN * 10 : 0;

      const nextPieces = pieces.slice();
      nextPieces[selected] = null;
      const refilled = nextPieces.every((p) => p === null)
        ? randomPieces(PIECE_COUNT)
        : nextPieces;

      setBoard(res.board);
      setPieces(refilled);
      setSelected(null);
      setHover(null);
      setScore((s) => s + placeScore + clearScore);
      if (clearedN > 0) setClears((c) => c + clearedN);

      setPlacedFx({
        cells: res.placed.filter((p) => !res.cleared.some((q) => samePos(p, q))),
        key,
      });
      if (clearedN > 0) setClearing({ cells: res.cleared, key });

      if (!hasAnyMove(refilled, res.board)) setGameOver(true);
    },
    [board, pieces, selected, gameOver]
  );

  // Keyboard shortcuts: 1-3 select, Esc deselect, R restart.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
      else if (e.key >= "1" && e.key <= "3") {
        const i = Number(e.key) - 1;
        if (pieces[i]) setSelected((prev) => (prev === i ? null : i));
      } else if (e.key.toLowerCase() === "r") restart();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pieces, restart]);

  return (
    <div className="game">
      <header className="game-header">
        <h1 className="title">
          <span className="c-r">R</span>
          <span className="c-g">G</span>
          <span className="c-b">B</span>
          <span className="title-rest">-Tronix</span>
        </h1>
        <div className="stats">
          <Stat label="Счёт" value={score} />
          <Stat label="Рекорд" value={best} />
          <Stat label="Очищено" value={clears} />
        </div>
      </header>

      <div className="game-body">
        <div className="board-wrap" ref={wrapRef}>
          <Board
            board={board}
            cell={cell}
            selected={selectedPiece}
            hover={hover}
            clearing={clearing}
            placedFx={placedFx}
            onHover={setHover}
            onPlace={doPlace}
          />
        </div>

        <PieceTray
          pieces={pieces}
          selected={selected}
          onSelect={onSelectPiece}
        />

        <p className="hint">
          Выберите набор → наведите на поле → кликните, чтобы поставить.
          Нельзя класть цвет, который уже есть в кружке.
        </p>

        <Legend />
      </div>

      {gameOver && (
        <div className="overlay">
          <div className="modal">
            <h2>Игра окончена</h2>
            <p>Ставить больше некуда.</p>
            <div className="modal-stats">
              <div>
                <span className="modal-num">{score}</span>
                <span className="modal-lbl">очков</span>
              </div>
              <div>
                <span className="modal-num">{clears}</span>
                <span className="modal-lbl">очищено</span>
              </div>
            </div>
            <button className="btn primary" onClick={restart}>
              Играть снова
            </button>
          </div>
        </div>
      )}

      <button className="restart-fab" onClick={restart} title="Новая игра (R)">
        ↺
      </button>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="stat">
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}

function Legend() {
  // A tiny reference of the additive-colour rules used to clear circles.
  const rules: { mix: number[]; result: number; label: string }[] = [
    { mix: [R], result: R, label: "R" },
    { mix: [G], result: G, label: "G" },
    { mix: [B], result: B, label: "B" },
    { mix: [R, G], result: R | G, label: "R+G" },
    { mix: [R, B], result: R | B, label: "R+B" },
    { mix: [G, B], result: G | B, label: "G+B" },
    { mix: [R, G, B], result: R | G | B, label: "R+G+B" },
  ];
  return (
    <div className="legend">
      {rules.map((rule, i) => (
        <div className="legend-item" key={i}>
          <PieceGlyph mask={rule.result} size={22} />
          <span className="legend-label">
            {rule.label}
            {rule.result === (R | G | B) ? " → очистка" : ""}
          </span>
        </div>
      ))}
    </div>
  );
}
