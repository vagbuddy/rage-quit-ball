import type { SlotPos } from "../game/types";

// Imperative hit-testing used while a piece is dragged over the board.
export type BoardHandle = {
  containsClient: (clientX: number, clientY: number) => boolean;
  slotFromClient: (clientX: number, clientY: number) => SlotPos | null;
};

export const clientInsideRect = (
  rect: DOMRect | undefined,
  clientX: number,
  clientY: number
): boolean =>
  !!rect &&
  clientX >= rect.left &&
  clientX <= rect.right &&
  clientY >= rect.top &&
  clientY <= rect.bottom;
