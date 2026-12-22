import { useTranslation } from "react-i18next";

export type LastMoveStats = {
  combo: number;
  cleared: number;
  gained: number;
  lines: number;
  flowers: number;
};

interface Props {
  open: boolean;
  hexBoard: boolean;
  lastCombo: number;
  bestCombo: number;
  combo2Count: number;
  combo3Count: number;
  score: number;
  clears: number;
  lastMove: LastMoveStats | null;
  onClose: () => void;
}

const formatCombo = (value: number) => (value > 0 ? `×${value}` : "—");

export default function ComboModal({
  open,
  hexBoard,
  lastCombo,
  bestCombo,
  combo2Count,
  combo3Count,
  score,
  clears,
  lastMove,
  onClose,
}: Props) {
  const { t } = useTranslation();
  if (!open) return null;

  return (
    <div className="overlay" onClick={onClose}>
      <div
        className="modal combo-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="combo-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="combo-title">{t("comboModal.title")}</h2>
        <p>{hexBoard ? t("hintComboHex") : t("hintComboRgb")}</p>
        <div className="modal-stats modal-stats-grid">
          <div>
            <span className="modal-num">{formatCombo(lastCombo)}</span>
            <span className="modal-lbl">{t("comboModal.lastCombo")}</span>
          </div>
          <div>
            <span className="modal-num">{formatCombo(bestCombo)}</span>
            <span className="modal-lbl">{t("comboModal.bestCombo")}</span>
          </div>
          <div>
            <span className="modal-num">{combo2Count}</span>
            <span className="modal-lbl">{t("comboModal.combo2")}</span>
          </div>
          <div>
            <span className="modal-num">{combo3Count}</span>
            <span className="modal-lbl">{t("comboModal.combo3")}</span>
          </div>
          <div>
            <span className="modal-num">{score}</span>
            <span className="modal-lbl">{t("score")}</span>
          </div>
          <div>
            <span className="modal-num">{clears}</span>
            <span className="modal-lbl">{t("cleared")}</span>
          </div>
        </div>

        <div className="combo-last-move">
          <h3>{t("comboModal.lastMove")}</h3>
          {lastMove ? (
            <ul>
              <li>
                {t("comboModal.lastCombo")}: {formatCombo(lastMove.combo)}
              </li>
              <li>
                {t("cleared")}: {lastMove.cleared}
              </li>
              <li>
                {t("comboModal.gained")}: +{lastMove.gained}
              </li>
              {hexBoard && (
                <>
                  <li>
                    {t("comboModal.lines")}: {lastMove.lines}
                  </li>
                  <li>
                    {t("comboModal.flowers")}: {lastMove.flowers}
                  </li>
                </>
              )}
            </ul>
          ) : (
            <p>{t("comboModal.noMoves")}</p>
          )}
        </div>

        <button className="btn primary" onClick={onClose}>
          {t("comboModal.close")}
        </button>
      </div>
    </div>
  );
}
