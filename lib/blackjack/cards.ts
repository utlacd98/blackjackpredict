import type { Card, ParseResult, Rank, Suit } from "./types";

const SUITS: Record<string, Suit> = {
  s: "S",
  h: "H",
  d: "D",
  c: "C"
};

const FACE_RANKS: Record<string, Rank> = {
  a: "A",
  k: "K",
  q: "Q",
  j: "J",
  t: "10"
};

export const RANKS: Rank[] = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

export function normalizeRank(input: string): Rank | undefined {
  const normalized = input.trim().toLowerCase();
  if (normalized === "10") return "10";
  if (FACE_RANKS[normalized]) return FACE_RANKS[normalized];
  if (/^[2-9]$/.test(normalized)) return normalized as Rank;
  return undefined;
}

export function rankValue(rank: Rank): number {
  if (rank === "A") return 11;
  if (rank === "10" || rank === "J" || rank === "Q" || rank === "K") return 10;
  return Number(rank);
}

export function rankSortValue(rank: Rank): number {
  if (rank === "A") return 1;
  return rankValue(rank);
}

export function isTenValue(rank: Rank): boolean {
  return rankValue(rank) === 10;
}

export function cardToString(card: Card): string {
  return `${card.rank}${card.suit ?? ""}`;
}

export function cardsToString(cards: Card[]): string {
  return cards.map(cardToString).join(" ");
}

export function parseCardInput(input: string): ParseResult {
  const cards: Card[] = [];
  const errors: string[] = [];
  let i = 0;
  const source = input.trim();

  while (i < source.length) {
    const char = source[i]?.toLowerCase();

    if (!char || /[\s,;|/\\-]/.test(char)) {
      i += 1;
      continue;
    }

    let rank: Rank | undefined;

    if (source.slice(i, i + 2) === "10") {
      rank = "10";
      i += 2;
    } else {
      rank = normalizeRank(char);
      i += 1;
    }

    if (!rank) {
      errors.push(`Unrecognized card near "${source.slice(Math.max(0, i - 1), i + 2)}"`);
      continue;
    }

    const suitChar = source[i]?.toLowerCase();
    const suit = suitChar ? SUITS[suitChar] : undefined;
    if (suit) i += 1;

    cards.push(suit ? { rank, suit } : { rank });
  }

  return { cards, errors };
}

export function parseDealerUpcard(input: string): Card | undefined {
  return parseCardInput(input).cards[0];
}

export function cardKey(card: Card): string {
  return `${card.rank}${card.suit ?? "X"}`;
}

export function displayRank(rank: Rank): string {
  return rank === "10" ? "10" : rank;
}
