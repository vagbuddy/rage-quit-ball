// RGB combo follows cleared circle count. Easy/hex combo follows cleared
// groups: each line and each 7-ball flower counts as one group.

export function getClearMultiplier(clearedCount: number): number {
  if (clearedCount <= 0) return 0;
  if (clearedCount === 1) return 1;
  if (clearedCount === 2) return 2;
  return 3;
}

export function getGroupClearMultiplier(groupCount: number): number {
  if (groupCount <= 0) return 0;
  if (groupCount === 1) return 1;
  if (groupCount === 2) return 2;
  return 3;
}

export interface PlacementScore {
  placeScore: number;
  clearScore: number;
  combo: number;
  total: number;
}

// Placement still awards 1 point per circle. Clears keep the superlinear
// n²×10 bonus, then the combo multiplies that clear bonus.
export function scorePlacement(
  placedCount: number,
  clearedCount: number,
  combo = getClearMultiplier(clearedCount)
): PlacementScore {
  const placeScore = placedCount;
  const clearScore =
    clearedCount > 0 ? clearedCount * clearedCount * 10 * combo : 0;
  return {
    placeScore,
    clearScore,
    combo,
    total: placeScore + clearScore,
  };
}

export function scoreHexPlacement(
  placedCount: number,
  clearedCount: number,
  lineCount: number,
  flowerCount: number
): PlacementScore {
  return scorePlacement(
    placedCount,
    clearedCount,
    getGroupClearMultiplier(lineCount + flowerCount)
  );
}
