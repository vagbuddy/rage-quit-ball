import { useTranslation } from "react-i18next";
import { DIFFICULTIES, type Difficulty } from "../game/difficulty";
import "./DifficultySelector.css";

interface Props {
  difficulty: Difficulty;
  onChange: (difficulty: Difficulty) => void;
}

export default function DifficultySelector({ difficulty, onChange }: Props) {
  const { t } = useTranslation();
  return (
    <div
      className="difficulty-selector"
      role="radiogroup"
      aria-label={t("difficultyTitle")}
    >
      {DIFFICULTIES.map((id) => {
        const selected = difficulty === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={selected}
            className={`difficulty-option${selected ? " selected" : ""}`}
            data-difficulty={id}
            onClick={() => onChange(id)}
          >
            <span className="difficulty-text">{t(`difficulty.${id}`)}</span>
          </button>
        );
      })}
    </div>
  );
}
