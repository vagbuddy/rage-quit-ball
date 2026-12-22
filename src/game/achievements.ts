import type { TFunction } from "i18next";
import { DIFFICULTIES, type Difficulty } from "./difficulty";
import { B, G, R } from "./types";

export const METALS = ["bronze", "silver", "gold", "platinum"] as const;
export type Metal = (typeof METALS)[number];

export const DIFFICULTY_METAL: Record<Difficulty, Metal> = {
  easy: "bronze",
  medium: "silver",
  hard: "gold",
  rgb: "platinum",
};

export const HEX_PATTERNS = [
  "first_clear",
  "line_clear",
  "flower_clear",
  "clear_three",
  "board_clear",
] as const;

export const RGB_PATTERNS = [
  "first_clear",
  "yellow",
  "magenta",
  "cyan",
  "all_secondaries",
  "clear_three",
  "board_clear",
] as const;

export type HexPattern = (typeof HEX_PATTERNS)[number];
export type RgbPattern = (typeof RGB_PATTERNS)[number];
export type AchievementPattern = HexPattern | RgbPattern;
export type AchievementId = `${Difficulty}:${AchievementPattern}`;

export const achievementId = (
  difficulty: Difficulty,
  pattern: AchievementPattern
): AchievementId => `${difficulty}:${pattern}`;

export const patternsFor = (
  difficulty: Difficulty
): readonly AchievementPattern[] =>
  difficulty === "rgb" ? RGB_PATTERNS : HEX_PATTERNS;

export const parseAchievementId = (
  id: string
): { difficulty: Difficulty; pattern: AchievementPattern } | null => {
  const [difficulty, pattern] = id.split(":");
  if (!DIFFICULTIES.includes(difficulty as Difficulty) || !pattern) return null;
  const patterns = patternsFor(difficulty as Difficulty);
  if (!(patterns as readonly string[]).includes(pattern)) return null;
  return {
    difficulty: difficulty as Difficulty,
    pattern: pattern as AchievementPattern,
  };
};

const YELLOW = R | G;
const MAGENTA = R | B;
const CYAN = G | B;

export interface MoveAchievementInput {
  difficulty: Difficulty;
  resultMasks: number[];
  clearedCount: number;
  boardEmpty: boolean;
  alreadyUnlocked: Partial<Record<string, number>>;
  mixColors?: boolean;
  combo?: number;
  lineCount?: number;
  flowerCount?: number;
}

// Unlock ids are scoped to the current difficulty so each metal track is separate.
export function achievementsFromMove(
  input: MoveAchievementInput
): AchievementId[] {
  const ids: AchievementId[] = [];
  const masks = new Set(input.resultMasks);
  const mixColors = input.mixColors === true;
  const push = (pattern: AchievementPattern) => {
    ids.push(achievementId(input.difficulty, pattern));
  };

  if (input.clearedCount > 0) push("first_clear");
  if (!mixColors && (input.lineCount ?? 0) > 0) push("line_clear");
  if (!mixColors && (input.flowerCount ?? 0) > 0) push("flower_clear");
  if (mixColors && masks.has(YELLOW)) push("yellow");
  if (mixColors && masks.has(MAGENTA)) push("magenta");
  if (mixColors && masks.has(CYAN)) push("cyan");
  const combo = input.combo ?? (input.clearedCount >= 3 ? 3 : 0);
  if (combo >= 3) push("clear_three");
  if (input.boardEmpty && input.clearedCount > 0) push("board_clear");

  if (mixColors) {
    const unlocked = { ...input.alreadyUnlocked };
    for (const id of ids) unlocked[id] = unlocked[id] ?? 1;
    const yellow = achievementId(input.difficulty, "yellow");
    const magenta = achievementId(input.difficulty, "magenta");
    const cyan = achievementId(input.difficulty, "cyan");
    if (
      typeof unlocked[yellow] === "number" &&
      typeof unlocked[magenta] === "number" &&
      typeof unlocked[cyan] === "number"
    ) {
      push("all_secondaries");
    }
  }

  return ids;
}

export function achievementTitle(t: TFunction, id: string): string {
  const parsed = parseAchievementId(id);
  if (!parsed) return id;
  const metal = DIFFICULTY_METAL[parsed.difficulty];
  return `${t(`metal.${metal}`)} · ${t(
    `achievements.patterns.${parsed.pattern}.title`
  )}`;
}

export function achievementDesc(
  t: TFunction,
  difficulty: Difficulty,
  pattern: AchievementPattern
): string {
  if (pattern === "first_clear" || pattern === "clear_three") {
    return t(
      `achievements.patterns.${pattern}.${
        difficulty === "rgb" ? "descRgb" : "descHex"
      }`
    );
  }
  if (pattern === "line_clear") {
    return t(
      `achievements.patterns.line_clear.${
        difficulty === "hard" ? "descMono" : "descAny"
      }`
    );
  }
  if (pattern === "flower_clear") {
    return t(
      `achievements.patterns.flower_clear.${
        difficulty === "easy" ? "descAny" : "descMono"
      }`
    );
  }
  return t(`achievements.patterns.${pattern}.desc`);
}
