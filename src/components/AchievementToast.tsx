import { useTranslation } from "react-i18next";
import {
  achievementTitle,
  type AchievementId,
} from "../game/achievements";
import "./AchievementToast.css";

interface Props {
  ids: AchievementId[];
}

export default function AchievementToast({ ids }: Props) {
  const { t } = useTranslation();
  if (ids.length === 0) return null;

  return (
    <div className="achievement-toast-stack" aria-live="polite">
      {ids.map((id) => (
        <div key={id} className="achievement-toast">
          <div className="achievement-toast-kicker">
            {t("achievements.unlocked")}
          </div>
          <div className="achievement-toast-title">
            {achievementTitle(t, id)}
          </div>
        </div>
      ))}
    </div>
  );
}
