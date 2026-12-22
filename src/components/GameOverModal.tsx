import { useTranslation } from "react-i18next";
import {
  achievementTitle,
  type AchievementId,
} from "../game/achievements";

interface Props {
  score: number;
  bestScore: number;
  isNewRecord: boolean;
  bestCombo: number;
  clears: number;
  gamesPlayed: number;
  unlockedAchievements: AchievementId[];
  onRestart: () => void;
  onViewBoard: () => void;
}

export default function GameOverModal({
  score,
  bestScore,
  isNewRecord,
  bestCombo,
  clears,
  gamesPlayed,
  unlockedAchievements,
  onRestart,
  onViewBoard,
}: Props) {
  const { t } = useTranslation();
  return (
    <div className="overlay">
      <div
        className="modal game-over-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="game-over-title"
      >
        <h2 id="game-over-title">
          {isNewRecord ? t("newRecord") : t("gameOver")}
        </h2>
        <p>{isNewRecord ? t("newRecordMessage") : t("noMoreMoves")}</p>
        <div className="modal-stats modal-stats-grid">
          <div>
            <span className="modal-num">{score}</span>
            <span className="modal-lbl">{t("points")}</span>
          </div>
          <div>
            <span className="modal-num">{bestScore}</span>
            <span className="modal-lbl">{t("bestScore")}</span>
          </div>
          <div>
            <span className="modal-num">
              {bestCombo > 0 ? `×${bestCombo}` : "—"}
            </span>
            <span className="modal-lbl">{t("combo")}</span>
          </div>
          <div>
            <span className="modal-num">{clears}</span>
            <span className="modal-lbl">{t("cleared")}</span>
          </div>
          <div>
            <span className="modal-num">{gamesPlayed}</span>
            <span className="modal-lbl">{t("gamesPlayed")}</span>
          </div>
        </div>

        {unlockedAchievements.length > 0 && (
          <div className="game-over-achievements">
            <div className="game-over-achievements-title">
              {t("achievements.unlocked")}
            </div>
            <ul>
              {unlockedAchievements.map((id) => (
                <li key={id}>{achievementTitle(t, id)}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="modal-actions">
          <button className="btn ghost" onClick={onViewBoard}>
            {t("viewBoard")}
          </button>
          <button className="btn primary" onClick={onRestart}>
            {t("playAgain")}
          </button>
        </div>
      </div>
    </div>
  );
}
