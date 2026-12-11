export const MAX_CLARIFICATION_ROUNDS = 2;

export function questionBounds(duration: number | null): { min: number; max: number } {
  if (duration == null) return { min: 3, max: 7 };
  if (duration <= 10) return { min: 3, max: 3 };
  if (duration <= 15) return { min: 3, max: 4 };
  if (duration <= 20) return { min: 4, max: 5 };
  return { min: 5, max: 7 };
}

export function forceStrategy(round: number, proceedAnyway: boolean): boolean {
  return proceedAnyway || round >= MAX_CLARIFICATION_ROUNDS;
}
