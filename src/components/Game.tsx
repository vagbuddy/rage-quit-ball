import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import Board from "./Board";
import HexBoard from "./HexBoard";
import PieceTray from "./PieceTray";
import { PieceGlyph } from "./PieceGlyph";
import AchievementToast from "./AchievementToast";
import ComboModal, { type LastMoveStats } from "./ComboModal";
import DifficultySelector from "./DifficultySelector";
import GameOverModal from "./GameOverModal";
import SettingsModal from "./SettingsModal";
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
import {
  achievementsFromMove,
  type AchievementId,
} from "../game/achievements";
import {
  getSavedDifficulty,
  getBestScore,
  getGamesPlayed,
  getUnlockedAchievements,
  recordBestScore,
  saveDifficulty,
  unlockAchievements,
  commitGameResult,
} from "../game/playerProgress";
import {
  playAchievementFeedback,
  playClearFeedback,
  playGameOverFeedback,
  playMixFeedback,
  playPlaceFeedback,
  playRecordFeedback,
  unlockAudio,
} from "../game/feedback";
import { scoreHexPlacement, scorePlacement } from "../game/scoring";
import {
  rulesFor,
  type Difficulty,
} from "../game/difficulty";
import {
  canPlaceHex,
  createHexBoard,
  hasAnyHexMove,
  hexBoardSize,
  isHexBoardEmpty,
  placeHexPiece,
  type HexBoard as HexBoardState,
} from "../game/hex";
import { randomHexPieces } from "../game/hexPieces";
import type { BoardHandle } from "./boardHandle";
import "./Game.css";

interface Fx {
  cells: SlotPos[];
  key: number;
}

const samePos = (a: SlotPos, b: SlotPos) => a.row === b.row && a.col === b.col;

const isRgbBoardEmpty = (board: Cell[][]): boolean =>
  board.every((row) => row.every((cellMask) => cellMask <= 0));

const viewportHeight = () =>
  window.visualViewport?.height ?? window.innerHeight;

// Fit the board into the leftover space under the header and above the tray.
const fitBoardCell = (
  hexBoard: boolean,
  availW: number,
  availH: number
): number => {
  if (!hexBoard) {
    const span = GRID_W + 0.68;
    return Math.max(18, Math.floor(Math.min(availW, availH) / span));
  }
  let cell = Math.max(18, Math.floor(availW / 9.4));
  while (cell > 18) {
    const size = cell / Math.sqrt(3);
    const pad = cell * 0.7;
    const { width, height } = hexBoardSize(size, pad);
    if (width <= availW && height <= availH) return cell;
    cell -= 1;
  }
  return 18;
};

const dealPieces = (difficulty: Difficulty): Piece[] =>
  rulesFor(difficulty).hexBoard
    ? randomHexPieces(PIECE_COUNT)
    : randomPieces(PIECE_COUNT);

export default function Game() {
  const { t } = useTranslation();
  const [difficulty, setDifficulty] = useState<Difficulty>(() =>
    getSavedDifficulty()
  );
  const rules = rulesFor(difficulty);

  const [rgbBoard, setRgbBoard] = useState<Cell[][]>(() => createBoard());
  const [hexBoard, setHexBoard] = useState<HexBoardState>(() => createHexBoard());
  const [pieces, setPieces] = useState<(Piece | null)[]>(() =>
    dealPieces(getSavedDifficulty())
  );
  const [selected, setSelected] = useState<number | null>(null);
  const [hover, setHover] = useState<SlotPos | null>(null);
  const [score, setScore] = useState(0);
  const [clears, setClears] = useState(0);
  const [best, setBest] = useState<number>(() =>
    getBestScore(getSavedDifficulty())
  );
  const [bestCombo, setBestCombo] = useState(0);
  const [lastCombo, setLastCombo] = useState(0);
  const [comboBannerKey, setComboBannerKey] = useState(0);
  const [comboBannerVisible, setComboBannerVisible] = useState(false);
  const [comboOpen, setComboOpen] = useState(false);
  const [combo2Count, setCombo2Count] = useState(0);
  const [combo3Count, setCombo3Count] = useState(0);
  const [lastMove, setLastMove] = useState<LastMoveStats | null>(null);
  const [gameOver, setGameOver] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [pendingDifficulty, setPendingDifficulty] = useState<Difficulty | null>(
    null
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [viewBoard, setViewBoard] = useState(false);
  const [toastIds, setToastIds] = useState<AchievementId[]>([]);
  const [sessionUnlocks, setSessionUnlocks] = useState<AchievementId[]>([]);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [gamesPlayed, setGamesPlayed] = useState(() => getGamesPlayed());

  const [clearing, setClearing] = useState<Fx>({ cells: [], key: 0 });
  const [placedFx, setPlacedFx] = useState<Fx>({ cells: [], key: 0 });
  const fxKey = useRef(0);
  const confirmBtnRef = useRef<HTMLButtonElement>(null);
  const gameKeyRef = useRef(`g-${Date.now()}`);
  const previousBestRef = useRef(getBestScore(getSavedDifficulty()));
  const resultCommittedRef = useRef(false);
  const sessionUnlocksRef = useRef<AchievementId[]>([]);

  const wrapRef = useRef<HTMLDivElement>(null);
  const boardApiRef = useRef<BoardHandle>(null);
  const selectedRef = useRef<number | null>(null);
  const suppressClickUntil = useRef(0);
  const [cell, setCell] = useState(46);
  useLayoutEffect(() => {
    const update = () => {
      const wrap = wrapRef.current;
      const w = wrap?.clientWidth || window.innerWidth;
      const availW = Math.min(520, Math.max(200, w - 4));
      const wrapTop = wrap?.getBoundingClientRect().top ?? 0;
      const body = wrap?.parentElement;
      const trayH = body?.querySelector(".tray")?.getBoundingClientRect().height ?? 88;
      const legendH =
        body?.querySelector(".legend")?.getBoundingClientRect().height ?? 48;
      const reservedBelow = trayH + legendH + 28;
      const availH = Math.max(
        160,
        viewportHeight() - wrapTop - reservedBelow
      );
      setCell(fitBoardCell(rules.hexBoard, availW, availH));
    };
    update();
    window.addEventListener("resize", update);
    window.visualViewport?.addEventListener("resize", update);
    return () => {
      window.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("resize", update);
    };
  }, [rules.hexBoard]);

  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);

  useEffect(() => {
    if (score > best) {
      const recorded = recordBestScore(difficulty, score);
      setBest(recorded.bestScore);
    }
  }, [score, best, difficulty]);

  useEffect(() => {
    if (toastIds.length === 0) return;
    const tid = window.setTimeout(() => setToastIds([]), 3600);
    return () => window.clearTimeout(tid);
  }, [toastIds]);

  useEffect(() => {
    if (!comboBannerVisible) return;
    const tid = window.setTimeout(() => setComboBannerVisible(false), 2000);
    return () => window.clearTimeout(tid);
  }, [comboBannerVisible, comboBannerKey]);

  const selectedPiece = selected != null ? pieces[selected] : null;
  selectedRef.current = selected;

  const hasProgress =
    score > 0 ||
    clears > 0 ||
    pieces.some((p) => p === null) ||
    (rules.hexBoard
      ? Object.values(hexBoard).some((mask) => mask > 0)
      : rgbBoard.some((row) => row.some((cellMask) => cellMask > 0)));

  const resetRound = useCallback(
    (nextDifficulty: Difficulty) => {
      setDifficulty(nextDifficulty);
      saveDifficulty(nextDifficulty);
      setRgbBoard(createBoard());
      setHexBoard(createHexBoard());
      setPieces(dealPieces(nextDifficulty));
      setSelected(null);
      setHover(null);
      setScore(0);
      setClears(0);
      setBest(getBestScore(nextDifficulty));
      setBestCombo(0);
      setLastCombo(0);
      setComboBannerKey(0);
      setComboBannerVisible(false);
      setComboOpen(false);
      setCombo2Count(0);
      setCombo3Count(0);
      setLastMove(null);
      setGameOver(false);
      setConfirmRestart(false);
      setPendingDifficulty(null);
      setViewBoard(false);
      setToastIds([]);
      setSessionUnlocks([]);
      sessionUnlocksRef.current = [];
      setIsNewRecord(false);
      setClearing({ cells: [], key: 0 });
      setPlacedFx({ cells: [], key: 0 });
      gameKeyRef.current = `g-${Date.now()}`;
      previousBestRef.current = getBestScore(nextDifficulty);
      resultCommittedRef.current = false;
    },
    []
  );

  const restart = useCallback(() => {
    resetRound(difficulty);
  }, [difficulty, resetRound]);

  const requestRestart = useCallback(() => {
    if (gameOver || !hasProgress) {
      restart();
      return;
    }
    setConfirmRestart(true);
  }, [gameOver, hasProgress, restart]);

  const cancelRestart = useCallback(() => {
    setConfirmRestart(false);
  }, []);

  const requestDifficulty = useCallback(
    (next: Difficulty) => {
      if (next === difficulty) return;
      if (gameOver || !hasProgress) {
        resetRound(next);
        return;
      }
      setPendingDifficulty(next);
    },
    [difficulty, gameOver, hasProgress, resetRound]
  );

  const onSelectPiece = useCallback(
    (i: number) => {
      if (!pieces[i] || gameOver) return;
      setSelected((prev) => (prev === i ? null : i));
    },
    [pieces, gameOver]
  );

  const finishMove = useCallback(
    (
      placed: SlotPos[],
      cleared: SlotPos[],
      nextPieces: (Piece | null)[],
      mixedMasks: number[],
      mixedCount: number,
      boardEmpty: boolean,
      canContinue: boolean,
      hexGroups?: { lines: number; flowers: number }
    ) => {
      const key = ++fxKey.current;
      const scored = hexGroups
        ? scoreHexPlacement(
            placed.length,
            cleared.length,
            hexGroups.lines,
            hexGroups.flowers
          )
        : scorePlacement(placed.length, cleared.length);
      const clearedN = cleared.length;
      const nextScore = score + scored.total;
      const nextClears = clears + clearedN;
      const nextBestCombo = Math.max(bestCombo, scored.combo);

      setPieces(nextPieces);
      setSelected(null);
      setHover(null);
      setScore(nextScore);
      setLastCombo(scored.combo);
      setLastMove({
        combo: scored.combo,
        cleared: clearedN,
        gained: scored.total,
        lines: hexGroups?.lines ?? 0,
        flowers: hexGroups?.flowers ?? 0,
      });
      if (scored.combo === 2) setCombo2Count((count) => count + 1);
      if (scored.combo >= 3) setCombo3Count((count) => count + 1);
      if (scored.combo >= 2) {
        setComboBannerVisible(true);
        setComboBannerKey((key) => key + 1);
      } else {
        setComboBannerVisible(false);
      }
      setBestCombo(nextBestCombo);
      if (clearedN > 0) setClears(nextClears);

      setPlacedFx({
        cells: placed.filter((p) => !cleared.some((q) => samePos(p, q))),
        key,
      });
      if (clearedN > 0) setClearing({ cells: cleared, key });

      playPlaceFeedback();
      if (clearedN > 0) playClearFeedback(scored.combo || 1);
      else if (mixedCount > 0) playMixFeedback();

      const newly = unlockAchievements(
        achievementsFromMove({
          difficulty,
          resultMasks: mixedMasks,
          clearedCount: clearedN,
          boardEmpty,
          alreadyUnlocked: getUnlockedAchievements(),
          mixColors: rules.mixColors,
          combo: scored.combo,
          lineCount: hexGroups?.lines,
          flowerCount: hexGroups?.flowers,
        })
      );
      if (newly.length > 0) {
        const merged = [...sessionUnlocksRef.current];
        for (const id of newly) {
          if (!merged.includes(id)) merged.push(id);
        }
        sessionUnlocksRef.current = merged;
        setSessionUnlocks(merged);
        setToastIds(newly);
        playAchievementFeedback();
      }

      if (!canContinue) {
        setGameOver(true);
        if (!resultCommittedRef.current) {
          resultCommittedRef.current = true;
          const result = commitGameResult({
            difficulty,
            score: nextScore,
            bestCombo: nextBestCombo,
            clears: nextClears,
            unlockedThisGame: sessionUnlocksRef.current,
            gameKey: gameKeyRef.current,
          });
          const newRecord =
            nextScore > previousBestRef.current && nextScore > 0;
          setBest(result.bestScore);
          setIsNewRecord(newRecord);
          setGamesPlayed(result.gamesPlayed);
          setViewBoard(false);
          if (newRecord) playRecordFeedback();
          else playGameOverFeedback();
        }
      }
    },
    [score, clears, bestCombo, rules.mixColors, difficulty]
  );

  const doPlace = useCallback(
    (anchor: SlotPos) => {
      const selectedIndex = selectedRef.current;
      if (
        gameOver ||
        selectedIndex == null ||
        settingsOpen ||
        comboOpen ||
        confirmRestart ||
        pendingDifficulty
      ) {
        return;
      }
      const piece = pieces[selectedIndex];
      if (!piece) return;

      const nextPieces = pieces.slice();
      nextPieces[selectedIndex] = null;
      const refilled = nextPieces.every((p) => p === null)
        ? dealPieces(difficulty)
        : nextPieces;

      if (rules.hexBoard) {
        if (!canPlaceHex(piece, anchor, hexBoard)) return;
        const res = placeHexPiece(piece, anchor, hexBoard, {
          monoFlowers: rules.monoFlowers,
          monoLines: rules.monoLines,
        });
        setHexBoard(res.board);
        finishMove(
          res.placed,
          res.cleared,
          refilled,
          res.placed.map(() => piece.color),
          0,
          isHexBoardEmpty(res.board),
          hasAnyHexMove(refilled, res.board),
          { lines: res.lineCount, flowers: res.flowerCount }
        );
        return;
      }

      if (!canPlace(piece, anchor, rgbBoard)) return;
      const res = placePiece(piece, anchor, rgbBoard);
      setRgbBoard(res.board);
      finishMove(
        res.placed,
        res.cleared,
        refilled,
        res.placed.map((p) => rgbBoard[p.row][p.col] | piece.color),
        res.placed.filter((p) => rgbBoard[p.row][p.col] > 0).length,
        isRgbBoardEmpty(res.board),
        hasAnyMove(refilled, res.board)
      );
    },
    [
      gameOver,
      settingsOpen,
      comboOpen,
      confirmRestart,
      pendingDifficulty,
      pieces,
      difficulty,
      rules.hexBoard,
      rules.monoFlowers,
      rules.monoLines,
      hexBoard,
      rgbBoard,
      finishMove,
    ]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (settingsOpen) {
        if (e.key === "Escape") {
          e.preventDefault();
          setSettingsOpen(false);
        }
        return;
      }
      if (comboOpen) {
        if (e.key === "Escape") {
          e.preventDefault();
          setComboOpen(false);
        }
        return;
      }
      if (pendingDifficulty) {
        if (e.key === "Escape") {
          e.preventDefault();
          setPendingDifficulty(null);
        }
        return;
      }
      if (confirmRestart) {
        if (e.key === "Escape") {
          e.preventDefault();
          cancelRestart();
        }
        return;
      }
      if (e.key === "Escape") {
        setSelected(null);
        if (gameOver) setViewBoard(false);
      } else if (e.key >= "1" && e.key <= "3") {
        const i = Number(e.key) - 1;
        if (pieces[i]) setSelected((prev) => (prev === i ? null : i));
      } else if (e.key.toLowerCase() === "r") requestRestart();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    pieces,
    confirmRestart,
    cancelRestart,
    requestRestart,
    settingsOpen,
    comboOpen,
    gameOver,
    pendingDifficulty,
  ]);

  useEffect(() => {
    if (confirmRestart) confirmBtnRef.current?.focus();
  }, [confirmRestart]);

  return (
    <div className="game">
      <header className="game-header">
        <div className="title-row">
          <h1 className="title">
            <span className="c-r">R</span>
            <span className="c-g">G</span>
            <span className="c-b">B</span>
            <span className="title-rest">-Tronix</span>
          </h1>
          <div className="title-actions">
            <button
              className="restart-fab restart-fab-header"
              onClick={requestRestart}
              title={t("restart")}
            >
              ↺
            </button>
            <button
              className="settings-fab"
              onClick={() => setSettingsOpen(true)}
              aria-label={t("settingsOpen")}
              title={t("settingsOpen")}
            >
              ⚙
            </button>
          </div>
        </div>
        <DifficultySelector
          difficulty={difficulty}
          onChange={requestDifficulty}
        />
        <div className="stats">
          <Stat label={t("score")} value={score} />
          <Stat label={t("bestScore")} value={best} />
          <Stat label={t("cleared")} value={clears} />
          <Stat
            label={t("combo")}
            value={bestCombo > 0 ? `×${bestCombo}` : "—"}
            onClick={() => setComboOpen(true)}
          />
        </div>
      </header>

      <div className="game-body">
        <div className="board-wrap" ref={wrapRef}>
          {rules.hexBoard ? (
            <HexBoard
              ref={boardApiRef}
              board={hexBoard}
              cell={cell}
              selected={selectedPiece}
              hover={hover}
              clearing={clearing}
              placedFx={placedFx}
              monoFlowers={rules.monoFlowers}
              monoLines={rules.monoLines}
              onHover={setHover}
              onPlace={(pos) => {
                if (Date.now() < suppressClickUntil.current) return;
                doPlace(pos);
              }}
            />
          ) : (
            <Board
              ref={boardApiRef}
              board={rgbBoard}
              cell={cell}
              selected={selectedPiece}
              hover={hover}
              clearing={clearing}
              placedFx={placedFx}
              onHover={setHover}
              onPlace={(pos) => {
                if (Date.now() < suppressClickUntil.current) return;
                doPlace(pos);
              }}
            />
          )}
          {comboBannerVisible && lastCombo >= 2 && !gameOver && (
            <div key={comboBannerKey} className="combo-banner" aria-live="polite">
              {t("comboBanner", { n: lastCombo })}
            </div>
          )}
        </div>

        <PieceTray
          pieces={pieces}
          selected={selected}
          hex={rules.hexBoard}
          cell={cell}
          disabled={
            gameOver ||
            settingsOpen ||
            comboOpen ||
            confirmRestart ||
            !!pendingDifficulty
          }
          onSelect={onSelectPiece}
          onDragStart={(i) => {
            selectedRef.current = i;
            setSelected(i);
          }}
          onDragHover={(clientX, clientY) => {
            const board = boardApiRef.current;
            if (!board?.containsClient(clientX, clientY)) {
              setHover(null);
              return;
            }
            setHover(board.slotFromClient(clientX, clientY));
          }}
          onDrop={(clientX, clientY) => {
            suppressClickUntil.current = Date.now() + 400;
            const board = boardApiRef.current;
            const slot =
              board?.containsClient(clientX, clientY)
                ? board.slotFromClient(clientX, clientY)
                : null;
            setHover(null);
            if (slot) doPlace(slot);
          }}
          onDragCancel={() => {
            suppressClickUntil.current = Date.now() + 400;
            setHover(null);
          }}
        />

        <div
          className={`board-footer${gameOver && viewBoard ? " viewing-board" : ""}`}
        >
          {rules.hexBoard ? (
            <HexLegend
              monoFlowers={rules.monoFlowers}
              monoLines={rules.monoLines}
            />
          ) : (
            <Legend />
          )}
          {gameOver && viewBoard && (
            <button
              className="btn primary view-board-back"
              onClick={() => setViewBoard(false)}
            >
              {t("backToResults")}
            </button>
          )}
        </div>
      </div>

      {gameOver && !viewBoard && (
        <GameOverModal
          score={score}
          bestScore={best}
          isNewRecord={isNewRecord}
          bestCombo={bestCombo}
          clears={clears}
          gamesPlayed={gamesPlayed}
          unlockedAchievements={sessionUnlocks}
          onRestart={restart}
          onViewBoard={() => setViewBoard(true)}
        />
      )}

      {confirmRestart && (
        <div className="overlay" onClick={cancelRestart}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="restart-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="restart-title">{t("restartConfirm.title")}</h2>
            <p>{t("restartConfirm.message")}</p>
            <div className="modal-actions">
              <button className="btn ghost" onClick={cancelRestart}>
                {t("restartConfirm.cancel")}
              </button>
              <button
                ref={confirmBtnRef}
                className="btn primary"
                onClick={restart}
              >
                {t("restartConfirm.confirm")}
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingDifficulty && (
        <div className="overlay" onClick={() => setPendingDifficulty(null)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="difficulty-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="difficulty-title">{t("difficultyConfirm.title")}</h2>
            <p>{t("difficultyConfirm.message")}</p>
            <div className="modal-actions">
              <button
                className="btn ghost"
                onClick={() => setPendingDifficulty(null)}
              >
                {t("difficultyConfirm.cancel")}
              </button>
              <button
                className="btn primary"
                onClick={() => resetRound(pendingDifficulty)}
              >
                {t("difficultyConfirm.confirm")}
              </button>
            </div>
          </div>
        </div>
      )}

      <ComboModal
        open={comboOpen}
        hexBoard={rules.hexBoard}
        lastCombo={lastCombo}
        bestCombo={bestCombo}
        combo2Count={combo2Count}
        combo3Count={combo3Count}
        score={score}
        clears={clears}
        lastMove={lastMove}
        onClose={() => setComboOpen(false)}
      />

      <SettingsModal
        open={settingsOpen}
        difficulty={difficulty}
        onClose={() => setSettingsOpen(false)}
      />

      <AchievementToast ids={toastIds} />

      <button
        className="restart-fab restart-fab-fixed"
        onClick={requestRestart}
        title={t("restart")}
      >
        ↺
      </button>
    </div>
  );
}

function Stat({
  label,
  value,
  onClick,
}: {
  label: string;
  value: number | string;
  onClick?: () => void;
}) {
  if (onClick) {
    return (
      <button type="button" className="stat stat-button" onClick={onClick}>
        <span className="stat-value">{value}</span>
        <span className="stat-label">{label}</span>
      </button>
    );
  }
  return (
    <div className="stat">
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}

function Legend() {
  const { t } = useTranslation();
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
            {rule.result === (R | G | B) ? t("legend.whiteClear") : ""}
          </span>
        </div>
      ))}
    </div>
  );
}

function HexLegend({
  monoFlowers,
  monoLines,
}: {
  monoFlowers: boolean;
  monoLines: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className="legend">
      <div className="legend-item">
        <span className="legend-label">
          {monoLines ? t("legend.lineMono") : t("legend.lineAny")}
        </span>
      </div>
      <div className="legend-item">
        <span className="legend-label">
          {monoFlowers ? t("legend.flowerMono") : t("legend.flowerAny")}
        </span>
      </div>
    </div>
  );
}
