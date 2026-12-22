import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  DIFFICULTY_METAL,
  achievementDesc,
  achievementId,
  patternsFor,
} from "../game/achievements";
import { DIFFICULTIES, type Difficulty } from "../game/difficulty";
import {
  getBestScores,
  getGamesPlayed,
  getPlayerPrefs,
  getUnlockedAchievements,
  setPlayerPrefs,
} from "../game/playerProgress";
import LanguageSelector from "./LanguageSelector";
import "./SettingsModal.css";

interface Props {
  open: boolean;
  difficulty: Difficulty;
  onClose: () => void;
}

export default function SettingsModal({ open, difficulty, onClose }: Props) {
  const { t } = useTranslation();
  const [prefs, setPrefs] = useState(() => getPlayerPrefs());
  const [patternDifficulty, setPatternDifficulty] =
    useState<Difficulty>(difficulty);
  const bestScores = useMemo(() => getBestScores(), [open]);
  const gamesPlayed = useMemo(() => getGamesPlayed(), [open]);
  const unlocked = useMemo(() => getUnlockedAchievements(), [open]);

  useEffect(() => {
    if (open) setPatternDifficulty(difficulty);
  }, [open, difficulty]);

  if (!open) return null;

  const togglePref = (key: "sound" | "vibration") => {
    const next = setPlayerPrefs({ [key]: !prefs[key] });
    setPrefs(next);
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div
        className="modal settings-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="settings-x"
          aria-label={t("settings.close")}
          onClick={onClose}
        >
          ×
        </button>
        <h2 id="settings-title">{t("settings.title")}</h2>

        <div className="settings-row">
          <span>{t("settings.language")}</span>
          <LanguageSelector />
        </div>
        <div className="settings-row">
          <span>{t("settings.sound")}</span>
          <button
            type="button"
            className={`settings-toggle${prefs.sound ? " on" : ""}`}
            onClick={() => togglePref("sound")}
          >
            {prefs.sound ? t("settings.on") : t("settings.off")}
          </button>
        </div>
        <div className="settings-row">
          <span>{t("settings.vibration")}</span>
          <button
            type="button"
            className={`settings-toggle${prefs.vibration ? " on" : ""}`}
            onClick={() => togglePref("vibration")}
          >
            {prefs.vibration ? t("settings.on") : t("settings.off")}
          </button>
        </div>

        <div className="settings-section">
          <h3>{t("settings.howToPlay")}</h3>
          <p className="settings-rules">
            {t("hintLead")} {t(`difficultyHint.${difficulty}`)}
          </p>
        </div>

        <div className="settings-section">
          <h3>{t("bestScores")}</h3>
          <div className="settings-best-list">
            {DIFFICULTIES.map((id) => (
              <div className="settings-best" key={id}>
                <span>{t(`difficulty.${id}`)}</span>
                <strong>{bestScores[id]}</strong>
              </div>
            ))}
            <div className="settings-best">
              <span>{t("gamesPlayed")}</span>
              <strong>{gamesPlayed}</strong>
            </div>
          </div>
        </div>

        <div className="settings-section">
          <h3>{t("achievements.title")}</h3>
          <div className="settings-diff-tabs">
            {DIFFICULTIES.map((id) => {
              const metal = DIFFICULTY_METAL[id];
              return (
                <button
                  key={id}
                  type="button"
                  className={`settings-diff-tab metal-${metal}${
                    patternDifficulty === id ? " active" : ""
                  }`}
                  onClick={() => setPatternDifficulty(id)}
                >
                  <span className="settings-metal">{t(`metal.${metal}`)}</span>
                  <span className="settings-metal-diff">
                    {t(`difficulty.${id}`)}
                  </span>
                </button>
              );
            })}
          </div>
          <ul className="settings-achievements">
            {patternsFor(patternDifficulty).map((pattern) => {
              const id = achievementId(patternDifficulty, pattern);
              const done = typeof unlocked[id] === "number";
              return (
                <li key={id} className={done ? "unlocked" : "locked"}>
                  <span className="settings-achievement-title">
                    {t(`achievements.patterns.${pattern}.title`)}
                  </span>
                  <span className="settings-achievement-desc">
                    {achievementDesc(t, patternDifficulty, pattern)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <button className="btn primary" onClick={onClose}>
          {t("settings.close")}
        </button>
      </div>
    </div>
  );
}
