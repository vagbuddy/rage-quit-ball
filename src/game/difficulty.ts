export const DIFFICULTIES = ["easy", "medium", "hard", "rgb"] as const;

export type Difficulty = (typeof DIFFICULTIES)[number];

export interface DifficultyRules {
  id: Difficulty;
  hexBoard: boolean;
  mixColors: boolean;
  monoFlowers: boolean;
  monoLines: boolean;
}

export const DIFFICULTY_RULES: Record<Difficulty, DifficultyRules> = {
  easy: {
    id: "easy",
    hexBoard: true,
    mixColors: false,
    monoFlowers: false,
    monoLines: false,
  },
  medium: {
    id: "medium",
    hexBoard: true,
    mixColors: false,
    monoFlowers: true,
    monoLines: false,
  },
  hard: {
    id: "hard",
    hexBoard: true,
    mixColors: false,
    monoFlowers: true,
    monoLines: true,
  },
  rgb: {
    id: "rgb",
    hexBoard: false,
    mixColors: true,
    monoFlowers: false,
    monoLines: false,
  },
};

export const isDifficulty = (value: unknown): value is Difficulty =>
  typeof value === "string" &&
  (DIFFICULTIES as readonly string[]).includes(value);

export const rulesFor = (difficulty: Difficulty): DifficultyRules =>
  DIFFICULTY_RULES[difficulty];
