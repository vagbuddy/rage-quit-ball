import {
  parseAchievementId,
  type AchievementId,
} from "./achievements";
import {
  DIFFICULTIES,
  isDifficulty,
  type Difficulty,
} from "./difficulty";

const BEST_KEY = "rgbtronix.best";
const BEST_KEY_V1 = "rgbtronix:best_v1";
const BEST_SCORES_KEY = "rgbtronix:best_scores_v1";
const DIFFICULTY_KEY = "rgbtronix:difficulty";
const ACHIEVEMENTS_KEY = "rgbtronix:achievements_v2";
const ACHIEVEMENTS_KEY_V1 = "rgbtronix:achievements_v1";
const STATS_KEY = "rgbtronix:player_stats_v1";
const PREFS_KEY = "rgbtronix:prefs_v1";
const LAST_RESULT_KEY = "rgbtronix:last_result_v1";

export type BestScores = Record<Difficulty, number>;

export type PlayerPrefs = {
  sound: boolean;
  vibration: boolean;
};

export type GameResultInput = {
  difficulty: Difficulty;
  score: number;
  bestCombo: number;
  clears: number;
  unlockedThisGame?: AchievementId[];
  gameKey?: string;
};

export type GameResultCommit = {
  bestScore: number;
  previousBest: number;
  isNewRecord: boolean;
  gamesPlayed: number;
  newlyUnlocked: AchievementId[];
};

const readJson = <T>(key: string, fallback: T): T => {
  try {
    if (typeof window === "undefined") return fallback;
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};

const writeJson = (key: string, value: unknown) => {
  try {
    if (typeof window === "undefined") return;
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore quota errors */
  }
};

const readBestNumber = (key: string): number => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return 0;
    const parsed =
      raw.startsWith("{") || raw.startsWith("[") ? Number.NaN : Number(raw);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
    const asJson = JSON.parse(raw) as unknown;
    return typeof asJson === "number" && asJson > 0 ? asJson : 0;
  } catch {
    return 0;
  }
};

const emptyBestScores = (): BestScores => ({
  easy: 0,
  medium: 0,
  hard: 0,
  rgb: 0,
});

const legacyBestScore = (): number =>
  Math.max(readBestNumber(BEST_KEY), readBestNumber(BEST_KEY_V1));

export const getBestScores = (): BestScores => {
  const stored = readJson<Partial<BestScores>>(BEST_SCORES_KEY, {});
  const next = emptyBestScores();
  for (const difficulty of DIFFICULTIES) {
    const value = stored[difficulty];
    next[difficulty] = typeof value === "number" && value > 0 ? value : 0;
  }
  // Old single-record games belong to the original RGB rules.
  next.rgb = Math.max(next.rgb, legacyBestScore());
  return next;
};

export const getBestScore = (difficulty: Difficulty = "rgb"): number =>
  getBestScores()[difficulty] || 0;

export const recordBestScore = (
  difficulty: Difficulty,
  score: number
): { bestScore: number; previousBest: number; isNewRecord: boolean } => {
  const scores = getBestScores();
  const previousBest = scores[difficulty] || 0;
  const isNewRecord = score > previousBest;
  if (isNewRecord) {
    scores[difficulty] = score;
    writeJson(BEST_SCORES_KEY, scores);
    if (difficulty === "rgb") {
      try {
        localStorage.setItem(BEST_KEY, String(score));
      } catch {
        /* ignore quota errors */
      }
      writeJson(BEST_KEY_V1, score);
    }
  }
  return {
    bestScore: Math.max(previousBest, score),
    previousBest,
    isNewRecord,
  };
};

export const getSavedDifficulty = (): Difficulty => {
  try {
    const raw = localStorage.getItem(DIFFICULTY_KEY);
    if (isDifficulty(raw)) return raw;
    // The removed rotation mode lived on the square RGB board.
    if (raw === "rotate") {
      saveDifficulty("rgb");
      return "rgb";
    }
  } catch {
    /* ignore */
  }
  return "easy";
};

export const saveDifficulty = (difficulty: Difficulty) => {
  try {
    localStorage.setItem(DIFFICULTY_KEY, difficulty);
  } catch {
    /* ignore quota errors */
  }
};

const migrateLegacyAchievements = (
  current: Partial<Record<string, number>>
): Partial<Record<string, number>> => {
  const legacy = readJson<Partial<Record<string, number>>>(
    ACHIEVEMENTS_KEY_V1,
    {}
  );
  let changed = false;
  // Old global unlocks belonged to the original RGB rules.
  for (const [id, stamp] of Object.entries(legacy)) {
    if (typeof stamp !== "number" || id.includes(":")) continue;
    const nextId = `rgb:${id}`;
    if (!parseAchievementId(nextId)) continue;
    if (typeof current[nextId] !== "number") {
      current[nextId] = stamp;
      changed = true;
    }
  }
  if (changed) writeJson(ACHIEVEMENTS_KEY, current);
  return current;
};

export const getUnlockedAchievements = (): Partial<
  Record<AchievementId, number>
> => {
  const current = readJson<Partial<Record<string, number>>>(
    ACHIEVEMENTS_KEY,
    {}
  );
  return migrateLegacyAchievements(current) as Partial<
    Record<AchievementId, number>
  >;
};

export const unlockAchievements = (ids: AchievementId[]): AchievementId[] => {
  const current = getUnlockedAchievements();
  const newlyUnlocked: AchievementId[] = [];
  const now = Date.now();
  for (const id of ids) {
    if (typeof current[id] !== "number") {
      current[id] = now;
      newlyUnlocked.push(id);
    }
  }
  if (newlyUnlocked.length > 0) {
    writeJson(ACHIEVEMENTS_KEY, current);
  }
  return newlyUnlocked;
};

export const getGamesPlayed = (): number => {
  const stats = readJson<{ gamesPlayed?: number }>(STATS_KEY, {});
  return typeof stats.gamesPlayed === "number" ? stats.gamesPlayed : 0;
};

export const incrementGamesPlayed = (): number => {
  const gamesPlayed = getGamesPlayed() + 1;
  writeJson(STATS_KEY, { gamesPlayed });
  return gamesPlayed;
};

export const getPlayerPrefs = (): PlayerPrefs => {
  const stored = readJson<Partial<PlayerPrefs>>(PREFS_KEY, {});
  return {
    sound: stored.sound !== false,
    vibration: stored.vibration !== false,
  };
};

export const setPlayerPrefs = (prefs: Partial<PlayerPrefs>): PlayerPrefs => {
  const next = { ...getPlayerPrefs(), ...prefs };
  writeJson(PREFS_KEY, next);
  return next;
};

export const loadLastGameResult = (
  gameKey?: string
): GameResultCommit | null => {
  const stored = readJson<{ gameKey?: string; result?: GameResultCommit } | null>(
    LAST_RESULT_KEY,
    null
  );
  if (!stored?.result) return null;
  if (gameKey && stored.gameKey && stored.gameKey !== gameKey) return null;
  return stored.result;
};

const saveLastGameResult = (
  gameKey: string | undefined,
  result: GameResultCommit
) => {
  writeJson(LAST_RESULT_KEY, { gameKey: gameKey || null, result });
};

// Persist local bests after a finished game. Achievements unlock during play.
export const commitGameResult = (input: GameResultInput): GameResultCommit => {
  const cached = loadLastGameResult(input.gameKey);
  if (cached && input.gameKey) return cached;

  const gamesPlayed = incrementGamesPlayed();
  const best = recordBestScore(input.difficulty, input.score);

  const result: GameResultCommit = {
    bestScore: best.bestScore,
    previousBest: best.previousBest,
    isNewRecord: best.isNewRecord && input.score > 0,
    gamesPlayed,
    newlyUnlocked: input.unlockedThisGame || [],
  };
  saveLastGameResult(input.gameKey, result);
  return result;
};
