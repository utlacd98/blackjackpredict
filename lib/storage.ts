import { cardsToString } from "./blackjack/cards";
import { evaluateHand, handSignature } from "./blackjack/hand";
import type { AppSettings, BankrollEvent, DashboardMetrics, GameRules, RoundRecord, TrainerStats } from "./blackjack/types";

export const STORAGE_KEY = "blackjack-edge-trainer:v1";

export const DEFAULT_RULES: GameRules = {
  deckCount: 6,
  dealerHitsSoft17: false,
  doubleAfterSplit: true,
  surrenderAllowed: "late",
  resplitAces: false,
  blackjackPayout: "3:2",
  penetration: 0.75,
  countingMode: "off"
};

export const DEFAULT_SETTINGS: AppSettings = {
  rules: DEFAULT_RULES,
  trainerDifficulty: "intermediate",
  currencyName: "Chips",
  customCurrencyName: "Chips",
  startingBankroll: 1000,
  currentBankroll: 1000,
  defaultBet: 25,
  themeIntensity: "Pro cockpit",
  soundEnabled: false,
  animationsEnabled: true,
  recommendationVisibility: "always"
};

export const DEFAULT_TRAINER_STATS: TrainerStats = {
  attempts: 0,
  correct: 0,
  totalDecisionTimeMs: 0,
  dailyStreak: 0,
  mistakes: {}
};

export interface PersistedData {
  version: number;
  createdAt: string;
  updatedAt: string;
  settings: AppSettings;
  rounds: RoundRecord[];
  bankrollEvents: BankrollEvent[];
  trainerStats: TrainerStats;
}

export function createInitialData(): PersistedData {
  const now = new Date().toISOString();
  return {
    version: 1,
    createdAt: now,
    updatedAt: now,
    settings: DEFAULT_SETTINGS,
    rounds: [],
    bankrollEvents: [
      {
        id: createId(),
        timestamp: now,
        amount: DEFAULT_SETTINGS.startingBankroll,
        balance: DEFAULT_SETTINGS.startingBankroll,
        reason: "Starting bankroll"
      }
    ],
    trainerStats: DEFAULT_TRAINER_STATS
  };
}

export function loadData(): PersistedData {
  if (typeof window === "undefined") return createInitialData();
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return createInitialData();
  try {
    return migrateData(JSON.parse(raw) as Partial<PersistedData>);
  } catch {
    return createInitialData();
  }
}

export function saveData(data: PersistedData): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      ...data,
      updatedAt: new Date().toISOString()
    })
  );
}

export function exportData(data: PersistedData): string {
  return JSON.stringify({ ...data, updatedAt: new Date().toISOString() }, null, 2);
}

export function importData(json: string): PersistedData {
  return migrateData(JSON.parse(json) as Partial<PersistedData>);
}

export function migrateData(raw: Partial<PersistedData>): PersistedData {
  const initial = createInitialData();
  const settings = {
    ...DEFAULT_SETTINGS,
    ...(raw.settings ?? {}),
    rules: {
      ...DEFAULT_RULES,
      ...(raw.settings?.rules ?? {})
    }
  };

  return {
    version: 1,
    createdAt: raw.createdAt ?? initial.createdAt,
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
    settings,
    rounds: Array.isArray(raw.rounds) ? raw.rounds : [],
    bankrollEvents: Array.isArray(raw.bankrollEvents) ? raw.bankrollEvents : initial.bankrollEvents,
    trainerStats: {
      ...DEFAULT_TRAINER_STATS,
      ...(raw.trainerStats ?? {}),
      mistakes: raw.trainerStats?.mistakes ?? {}
    }
  };
}

export function aggregateMetrics(rounds: RoundRecord[], settings: AppSettings): DashboardMetrics {
  const totalHands = rounds.length;
  const wins = rounds.filter((round) => round.result === "win" || round.result === "blackjack").length;
  const losses = rounds.filter((round) => ["loss", "bust", "surrender"].includes(round.result ?? "")).length;
  const pushes = rounds.filter((round) => round.result === "push").length;
  const blackjacks = rounds.filter((round) => round.result === "blackjack").length;
  const busts = rounds.filter((round) => round.result === "bust").length;
  const netProfit = rounds.reduce((sum, round) => sum + round.netCurrencyChange, 0);
  const averageBet = totalHands ? rounds.reduce((sum, round) => sum + round.betAmount, 0) / totalHands : 0;
  const largestWin = rounds.reduce((max, round) => Math.max(max, round.netCurrencyChange), 0);
  const largestLoss = rounds.reduce((min, round) => Math.min(min, round.netCurrencyChange), 0);
  const gradedRounds = rounds.filter((round) => typeof round.wasUserMoveCorrect === "boolean");
  const correctRounds = gradedRounds.filter((round) => round.wasUserMoveCorrect).length;
  const accuracy = gradedRounds.length ? correctRounds / gradedRounds.length : 0;
  const timedRounds = rounds.filter((round) => typeof round.decisionTimeMs === "number");
  const averageDecisionTimeMs = timedRounds.length ? timedRounds.reduce((sum, round) => sum + (round.decisionTimeMs ?? 0), 0) / timedRounds.length : 0;
  const fastestCorrectDecisionMs = timedRounds
    .filter((round) => round.wasUserMoveCorrect)
    .reduce<number | undefined>((fastest, round) => {
      if (typeof round.decisionTimeMs !== "number") return fastest;
      return fastest === undefined ? round.decisionTimeMs : Math.min(fastest, round.decisionTimeMs);
    }, undefined);

  return {
    totalHands,
    wins,
    losses,
    pushes,
    blackjacks,
    busts,
    winRate: totalHands ? wins / totalHands : 0,
    netProfit,
    startingBankroll: settings.startingBankroll,
    currentBankroll: settings.currentBankroll,
    bestSession: largestWin,
    worstSession: largestLoss,
    averageBet,
    largestWin,
    largestLoss,
    accuracy,
    averageDecisionTimeMs,
    fastestCorrectDecisionMs,
    mostCommonMistake: mostCommonMistake(rounds),
    mistakeRateByHandType: mistakeRateByHandType(rounds),
    dealerPerformance: dealerPerformance(rounds),
    playerTotalPerformance: playerTotalPerformance(rounds),
    bankrollSeries: bankrollSeries(rounds, settings.startingBankroll),
    accuracyTrend: accuracyTrend(rounds),
    decisionSpeedTrend: decisionSpeedTrend(rounds),
    recentRounds: [...rounds].slice(-8).reverse(),
    insights: buildInsights(rounds)
  };
}

function mostCommonMistake(rounds: RoundRecord[]): string {
  const mistakes = new Map<string, number>();
  for (const round of rounds) {
    if (round.wasUserMoveCorrect !== false) continue;
    const label = `${handSignature(round.playerCards)} vs ${round.dealerUpcard?.rank ?? "?"}: chose ${round.userMove ?? "none"} over ${round.recommendedMove}`;
    mistakes.set(label, (mistakes.get(label) ?? 0) + 1);
  }
  return [...mistakes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "No repeated leak yet";
}

function mistakeRateByHandType(rounds: RoundRecord[]): DashboardMetrics["mistakeRateByHandType"] {
  const buckets = {
    hard: { total: 0, mistakes: 0 },
    soft: { total: 0, mistakes: 0 },
    pair: { total: 0, mistakes: 0 },
    blackjack: { total: 0, mistakes: 0 },
    bust: { total: 0, mistakes: 0 }
  };

  for (const round of rounds) {
    if (typeof round.wasUserMoveCorrect !== "boolean") continue;
    const type = evaluateHand(round.playerCards).handType;
    buckets[type].total += 1;
    if (!round.wasUserMoveCorrect) buckets[type].mistakes += 1;
  }

  return Object.fromEntries(
    Object.entries(buckets).map(([key, bucket]) => [key, bucket.total ? bucket.mistakes / bucket.total : 0])
  ) as DashboardMetrics["mistakeRateByHandType"];
}

function dealerPerformance(rounds: RoundRecord[]): DashboardMetrics["dealerPerformance"] {
  const buckets = new Map<string, { hands: number; wins: number; net: number }>();
  for (const round of rounds) {
    const dealer = round.dealerUpcard?.rank ?? "?";
    const bucket = buckets.get(dealer) ?? { hands: 0, wins: 0, net: 0 };
    bucket.hands += 1;
    if (round.result === "win" || round.result === "blackjack") bucket.wins += 1;
    bucket.net += round.netCurrencyChange;
    buckets.set(dealer, bucket);
  }
  return [...buckets.entries()]
    .map(([dealer, bucket]) => ({ dealer, hands: bucket.hands, winRate: bucket.hands ? bucket.wins / bucket.hands : 0, net: bucket.net }))
    .sort((a, b) => a.dealer.localeCompare(b.dealer, undefined, { numeric: true }));
}

function playerTotalPerformance(rounds: RoundRecord[]): DashboardMetrics["playerTotalPerformance"] {
  const buckets = new Map<string, { hands: number; correct: number; graded: number; net: number }>();
  for (const round of rounds) {
    const label = evaluateHand(round.playerCards).label;
    const bucket = buckets.get(label) ?? { hands: 0, correct: 0, graded: 0, net: 0 };
    bucket.hands += 1;
    if (typeof round.wasUserMoveCorrect === "boolean") {
      bucket.graded += 1;
      if (round.wasUserMoveCorrect) bucket.correct += 1;
    }
    bucket.net += round.netCurrencyChange;
    buckets.set(label, bucket);
  }
  return [...buckets.entries()]
    .map(([total, bucket]) => ({ total, hands: bucket.hands, accuracy: bucket.graded ? bucket.correct / bucket.graded : 0, net: bucket.net }))
    .sort((a, b) => b.hands - a.hands)
    .slice(0, 10);
}

function bankrollSeries(rounds: RoundRecord[], startingBankroll: number): DashboardMetrics["bankrollSeries"] {
  let balance = startingBankroll;
  return rounds.map((round, index) => {
    balance += round.netCurrencyChange;
    return { hand: index + 1, balance, timestamp: round.timestamp };
  });
}

function accuracyTrend(rounds: RoundRecord[]): DashboardMetrics["accuracyTrend"] {
  let graded = 0;
  let correct = 0;
  return rounds
    .map((round, index) => {
      if (typeof round.wasUserMoveCorrect === "boolean") {
        graded += 1;
        if (round.wasUserMoveCorrect) correct += 1;
      }
      return { hand: index + 1, accuracy: graded ? correct / graded : 0 };
    })
    .filter((point) => point.hand > 0);
}

function decisionSpeedTrend(rounds: RoundRecord[]): DashboardMetrics["decisionSpeedTrend"] {
  return rounds
    .map((round, index) => ({ hand: index + 1, ms: round.decisionTimeMs ?? 0 }))
    .filter((point) => point.ms > 0);
}

function buildInsights(rounds: RoundRecord[]): string[] {
  const insights: string[] = [
    "Blackjack has random variance. This app tracks strategy quality and session patterns, but it does not guarantee outcomes."
  ];
  const hard16Vs10Mistakes = rounds.filter(
    (round) => handSignature(round.playerCards) === "hard 16" && round.dealerUpcard?.rank === "10" && round.wasUserMoveCorrect === false
  ).length;
  const softMistakes = rounds.filter((round) => evaluateHand(round.playerCards).handType === "soft" && round.wasUserMoveCorrect === false).length;
  const pair88Misses = rounds.filter((round) => cardsToString(round.playerCards).replace(/\s/g, "") === "88" && round.wasUserMoveCorrect === false).length;

  if (hard16Vs10Mistakes > 0) insights.push("Possible leak: you have missed hard 16 against dealer 10 decisions.");
  if (softMistakes > 0) insights.push("Possible leak: soft total decisions are costing accuracy.");
  if (pair88Misses > 0) insights.push("Possible leak: split opportunities with 8,8 need review.");
  if (rounds.length < 20) insights.push("More logged hands will make leak detection more useful.");

  return insights;
}

export function createId(): string {
  if (typeof globalThis.crypto !== "undefined" && "randomUUID" in globalThis.crypto) return globalThis.crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
