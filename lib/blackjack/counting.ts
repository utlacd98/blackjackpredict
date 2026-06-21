import { rankValue } from "./cards";
import type { Card, CountSnapshot, GameRules } from "./types";

export function hiLoValue(card: Card): number {
  const value = rankValue(card.rank);
  if (value >= 2 && value <= 6) return 1;
  if (value >= 7 && value <= 9) return 0;
  return -1;
}

export function countCards(cards: Card[]): number {
  return cards.reduce((sum, card) => sum + hiLoValue(card), 0);
}

export function estimateDecksRemaining(deckCount: number, seenCards: number): number {
  return Math.max(0.25, deckCount - seenCards / 52);
}

export function calculateTrueCount(runningCount: number, decksRemaining: number): number {
  return Number((runningCount / Math.max(0.25, decksRemaining)).toFixed(1));
}

export function makeCountSnapshot(runningCount: number, seenCards: number, rules: GameRules): CountSnapshot {
  const decksRemaining = estimateDecksRemaining(rules.deckCount, seenCards);
  return {
    runningCount,
    decksRemaining,
    seenCards,
    trueCount: calculateTrueCount(runningCount, decksRemaining)
  };
}
