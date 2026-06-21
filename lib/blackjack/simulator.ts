import { RANKS, rankValue } from "./cards";
import { evaluateHand } from "./hand";
import { recommendMove } from "./strategy";
import type { Card, GameRules, RoundResult, StrategyMove, TrainerDifficulty, TrainerScenario } from "./types";

export interface ShoeState {
  cards: Card[];
  seenCards: Card[];
}

export interface Settlement {
  result: RoundResult;
  net: number;
}

const SUITS = ["S", "H", "D", "C"] as const;

export function createShoe(deckCount: number): ShoeState {
  const cards: Card[] = [];
  for (let deck = 0; deck < deckCount; deck += 1) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        cards.push({ rank, suit });
      }
    }
  }
  return { cards: shuffle(cards), seenCards: [] };
}

export function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function shouldShuffleShoe(shoe: ShoeState, rules: GameRules): boolean {
  const totalCards = rules.deckCount * 52;
  const usedRatio = shoe.seenCards.length / totalCards;
  return shoe.cards.length < 18 || usedRatio >= rules.penetration;
}

export function drawCard(shoe: ShoeState): Card {
  const card = shoe.cards.pop();
  if (!card) throw new Error("Shoe is empty");
  shoe.seenCards.push(card);
  return card;
}

export function dealerShouldHit(hand: Card[], rules: GameRules): boolean {
  const evaluation = evaluateHand(hand);
  if (evaluation.total < 17) return true;
  if (evaluation.total === 17 && evaluation.isSoft && rules.dealerHitsSoft17) return true;
  return false;
}

export function playDealerHand(shoe: ShoeState, dealerHand: Card[], rules: GameRules): Card[] {
  const finalHand = [...dealerHand];
  while (dealerShouldHit(finalHand, rules)) {
    finalHand.push(drawCard(shoe));
  }
  return finalHand;
}

export function settleRound(playerHand: Card[], dealerHand: Card[], bet: number, rules: GameRules, options?: { surrendered?: boolean; doubled?: boolean }): Settlement {
  const wager = options?.doubled ? bet * 2 : bet;
  const player = evaluateHand(playerHand);
  const dealer = evaluateHand(dealerHand);

  if (options?.surrendered) return { result: "surrender", net: -bet / 2 };
  if (player.isBlackjack && !dealer.isBlackjack) return { result: "blackjack", net: rules.blackjackPayout === "3:2" ? bet * 1.5 : bet * 1.2 };
  if (player.isBlackjack && dealer.isBlackjack) return { result: "push", net: 0 };
  if (player.isBust) return { result: "bust", net: -wager };
  if (dealer.isBust) return { result: "win", net: wager };
  if (player.total > dealer.total) return { result: "win", net: wager };
  if (player.total < dealer.total) return { result: "loss", net: -wager };
  return { result: "push", net: 0 };
}

export function generateTrainerScenario(difficulty: TrainerDifficulty, rules: GameRules): TrainerScenario {
  const scenario = pickScenario(difficulty);
  const recommendation = recommendMove({
    playerCards: scenario.playerCards,
    dealerUpcard: scenario.dealerUpcard,
    rules
  });

  return {
    id: cryptoSafeId(),
    difficulty,
    playerCards: scenario.playerCards,
    dealerUpcard: scenario.dealerUpcard,
    recommendation,
    createdAt: new Date().toISOString()
  };
}

function pickScenario(difficulty: TrainerDifficulty): { playerCards: Card[]; dealerUpcard: Card } {
  const hard = [
    ["10 6", "10"],
    ["9 7", "6"],
    ["8 4", "3"],
    ["7 2", "5"],
    ["10 2", "4"],
    ["10 5", "10"]
  ];
  const soft = [
    ["a 7", "9"],
    ["a 6", "4"],
    ["a 3", "6"],
    ["a 8", "6"],
    ["a 5", "2"]
  ];
  const pairs = [
    ["8 8", "10"],
    ["a a", "9"],
    ["9 9", "7"],
    ["2 2", "3"],
    ["5 5", "10"],
    ["10 q", "6"]
  ];
  const advanced = [
    ["10 6", "9"],
    ["10 5", "10"],
    ["10 7", "a"],
    ["7 7", "8"],
    ["a 7", "2"],
    ["4 4", "5"]
  ];

  const pool =
    difficulty === "beginner"
      ? hard
      : difficulty === "intermediate"
        ? [...hard, ...soft, ...pairs]
        : difficulty === "advanced"
          ? [...soft, ...pairs, ...advanced]
          : [...hard, ...soft, ...pairs, ...advanced];

  const [player, dealer] = pool[Math.floor(Math.random() * pool.length)];
  return {
    playerCards: player.split(" ").map(cardFromToken),
    dealerUpcard: cardFromToken(dealer)
  };
}

function cardFromToken(token: string): Card {
  const normalized = token.toUpperCase();
  if (normalized === "T") return { rank: "10" };
  if (normalized === "A" || normalized === "J" || normalized === "Q" || normalized === "K") return { rank: normalized };
  if (normalized === "10" || /^[2-9]$/.test(normalized)) return { rank: normalized as Card["rank"] };
  throw new Error(`Invalid card token ${token}`);
}

export function cryptoSafeId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function cardPipValue(card: Card): number {
  return card.rank === "A" ? 11 : rankValue(card.rank);
}

export function moveLabel(move: StrategyMove): string {
  return move.charAt(0).toUpperCase() + move.slice(1);
}
