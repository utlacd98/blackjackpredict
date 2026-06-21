import { rankValue } from "./cards";
import type { Card, HandEvaluation, Rank } from "./types";

export function evaluateHand(cards: Card[]): HandEvaluation {
  const hardTotal = cards.reduce((sum, card) => sum + (card.rank === "A" ? 1 : rankValue(card.rank)), 0);
  let total = cards.reduce((sum, card) => sum + rankValue(card.rank), 0);
  let softAces = cards.filter((card) => card.rank === "A").length;

  while (total > 21 && softAces > 0) {
    total -= 10;
    softAces -= 1;
  }

  const isSoft = softAces > 0;
  const isPair = cards.length === 2 && rankValue(cards[0].rank) === rankValue(cards[1].rank);
  const pairValue = isPair ? rankValue(cards[0].rank) : undefined;
  const pairRank = isPair ? normalizePairRank(cards[0].rank, cards[1].rank) : undefined;
  const isBlackjack = cards.length === 2 && total === 21;
  const isBust = total > 21;
  const handType = isBust ? "bust" : isBlackjack ? "blackjack" : isPair ? "pair" : isSoft ? "soft" : "hard";
  const label = makeHandLabel({ total, isSoft, isPair, pairRank, isBlackjack, isBust });

  return {
    cards,
    total,
    hardTotal,
    softTotal: total,
    isSoft,
    isPair,
    pairRank,
    pairValue,
    isBlackjack,
    isBust,
    handType,
    label
  };
}

function normalizePairRank(first: Rank, second: Rank): Rank {
  if (rankValue(first) === 10 && rankValue(second) === 10) return "10";
  return first;
}

function makeHandLabel(input: {
  total: number;
  isSoft: boolean;
  isPair: boolean;
  pairRank?: Rank;
  isBlackjack: boolean;
  isBust: boolean;
}): string {
  if (input.isBlackjack) return "Blackjack";
  if (input.isBust) return `Bust ${input.total}`;
  if (input.isPair && input.pairRank) return `Pair of ${input.pairRank}s`;
  if (input.isSoft) return `Soft ${input.total}`;
  return `Hard ${input.total}`;
}

export function canSplit(cards: Card[]): boolean {
  return evaluateHand(cards).isPair;
}

export function isNaturalBlackjack(cards: Card[]): boolean {
  return evaluateHand(cards).isBlackjack;
}

export function handSignature(cards: Card[]): string {
  const evaluation = evaluateHand(cards);
  if (evaluation.isPair && evaluation.pairRank) return `${evaluation.pairRank},${evaluation.pairRank}`;
  if (evaluation.isSoft) return `soft ${evaluation.total}`;
  return `hard ${evaluation.total}`;
}
