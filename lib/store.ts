"use client";

import { countCards, makeCountSnapshot } from "./blackjack/counting";
import type { AppSettings, BankrollEvent, Card, GameRules, RoundRecord, StrategyMove, TrainerStats } from "./blackjack/types";
import {
  DEFAULT_SETTINGS,
  DEFAULT_TRAINER_STATS,
  aggregateMetrics,
  createId,
  createInitialData,
  exportData,
  importData,
  loadData,
  saveData,
  type PersistedData
} from "./storage";
import { useMemo } from "react";
import { create } from "zustand";

interface StoreState extends PersistedData {
  hydrated: boolean;
  hydrate: () => void;
  setSettings: (settings: Partial<AppSettings>) => void;
  setRules: (rules: Partial<GameRules>) => void;
  addRound: (round: Omit<RoundRecord, "id" | "timestamp" | "ruleSnapshot"> & { ruleSnapshot?: GameRules }) => void;
  updateRound: (id: string, patch: Partial<RoundRecord>) => void;
  deleteRound: (id: string) => void;
  resetData: () => void;
  importBackup: (json: string) => void;
  exportBackup: () => string;
  adjustBankroll: (amount: number, reason: string) => void;
  resetBankroll: (amount?: number) => void;
  recordTrainerDecision: (correct: boolean, decisionTimeMs: number, mistakeKey?: string) => void;
  visibleCountSnapshot: (cards: Card[]) => ReturnType<typeof makeCountSnapshot>;
}

const initial = createInitialData();

export const useBlackjackStore = create<StoreState>((set, get) => ({
  ...initial,
  hydrated: false,
  hydrate: () => {
    const data = loadData();
    set({ ...data, hydrated: true });
  },
  setSettings: (settings) => {
    set((state) => persistState({ ...state, settings: { ...state.settings, ...settings } }));
  },
  setRules: (rules) => {
    set((state) =>
      persistState({
        ...state,
        settings: {
          ...state.settings,
          rules: {
            ...state.settings.rules,
            ...rules
          }
        }
      })
    );
  },
  addRound: (round) => {
    set((state) => {
      const fullRound: RoundRecord = {
        ...round,
        id: createId(),
        timestamp: new Date().toISOString(),
        ruleSnapshot: round.ruleSnapshot ?? state.settings.rules
      };
      const currentBankroll = state.settings.currentBankroll + fullRound.netCurrencyChange;
      const bankrollEvent: BankrollEvent | undefined =
        fullRound.netCurrencyChange === 0
          ? undefined
          : {
              id: createId(),
              timestamp: fullRound.timestamp,
              amount: fullRound.netCurrencyChange,
              balance: currentBankroll,
              reason: `${fullRound.mode} ${fullRound.result ?? "round"}`
            };
      return persistState({
        ...state,
        settings: { ...state.settings, currentBankroll },
        rounds: [...state.rounds, fullRound],
        bankrollEvents: bankrollEvent ? [...state.bankrollEvents, bankrollEvent] : state.bankrollEvents
      });
    });
  },
  updateRound: (id, patch) => {
    set((state) => persistState({ ...state, rounds: state.rounds.map((round) => (round.id === id ? { ...round, ...patch } : round)) }));
  },
  deleteRound: (id) => {
    set((state) => persistState({ ...state, rounds: state.rounds.filter((round) => round.id !== id) }));
  },
  resetData: () => {
    const data = createInitialData();
    saveData(data);
    set({ ...data, hydrated: true });
  },
  importBackup: (json) => {
    const data = importData(json);
    saveData(data);
    set({ ...data, hydrated: true });
  },
  exportBackup: () => exportData(get()),
  adjustBankroll: (amount, reason) => {
    set((state) => {
      const balance = state.settings.currentBankroll + amount;
      return persistState({
        ...state,
        settings: { ...state.settings, currentBankroll: balance },
        bankrollEvents: [
          ...state.bankrollEvents,
          {
            id: createId(),
            timestamp: new Date().toISOString(),
            amount,
            balance,
            reason
          }
        ]
      });
    });
  },
  resetBankroll: (amount) => {
    set((state) => {
      const balance = amount ?? state.settings.startingBankroll;
      return persistState({
        ...state,
        settings: { ...state.settings, currentBankroll: balance },
        bankrollEvents: [
          ...state.bankrollEvents,
          {
            id: createId(),
            timestamp: new Date().toISOString(),
            amount: balance,
            balance,
            reason: "Bankroll reset"
          }
        ]
      });
    });
  },
  recordTrainerDecision: (correct, decisionTimeMs, mistakeKey) => {
    set((state) => {
      const today = new Date().toISOString().slice(0, 10);
      const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
      const dailyStreak =
        state.trainerStats.lastTrainingDate === today
          ? state.trainerStats.dailyStreak
          : state.trainerStats.lastTrainingDate === yesterday
            ? state.trainerStats.dailyStreak + 1
            : 1;
      const mistakes = { ...state.trainerStats.mistakes };
      if (!correct && mistakeKey) mistakes[mistakeKey] = (mistakes[mistakeKey] ?? 0) + 1;
      const trainerStats: TrainerStats = {
        ...state.trainerStats,
        attempts: state.trainerStats.attempts + 1,
        correct: state.trainerStats.correct + (correct ? 1 : 0),
        totalDecisionTimeMs: state.trainerStats.totalDecisionTimeMs + decisionTimeMs,
        fastestCorrectMs: correct
          ? state.trainerStats.fastestCorrectMs === undefined
            ? decisionTimeMs
            : Math.min(state.trainerStats.fastestCorrectMs, decisionTimeMs)
          : state.trainerStats.fastestCorrectMs,
        dailyStreak,
        lastTrainingDate: today,
        mistakes
      };
      return persistState({ ...state, trainerStats });
    });
  },
  visibleCountSnapshot: (cards) => {
    const state = get();
    const roundCards = state.rounds.flatMap((round) => [round.dealerUpcard, ...round.playerCards, ...(round.dealerFinalHand ?? [])].filter(Boolean) as Card[]);
    const seenCards = [...roundCards, ...cards];
    const running = countCards(seenCards);
    return makeCountSnapshot(running, seenCards.length, state.settings.rules);
  }
}));

export function useDashboardMetrics() {
  const rounds = useBlackjackStore((state) => state.rounds);
  const settings = useBlackjackStore((state) => state.settings);
  return useMemo(() => aggregateMetrics(rounds, settings), [rounds, settings]);
}

function persistState<T extends PersistedData & { hydrated?: boolean }>(state: T): T {
  const data: PersistedData = {
    version: state.version,
    createdAt: state.createdAt,
    updatedAt: new Date().toISOString(),
    settings: state.settings ?? DEFAULT_SETTINGS,
    rounds: state.rounds ?? [],
    bankrollEvents: state.bankrollEvents ?? [],
    trainerStats: state.trainerStats ?? DEFAULT_TRAINER_STATS
  };
  saveData(data);
  return {
    ...state,
    ...data
  };
}

export function moveColor(move: StrategyMove): string {
  switch (move) {
    case "hit":
      return "text-edge-blue border-edge-blue/40 bg-edge-blue/10";
    case "stand":
      return "text-edge-green border-edge-green/40 bg-edge-green/10";
    case "double":
      return "text-edge-gold border-edge-gold/50 bg-edge-gold/10";
    case "split":
      return "text-cyan-200 border-cyan-300/40 bg-cyan-300/10";
    case "surrender":
      return "text-edge-red border-edge-red/45 bg-edge-red/10";
    case "insurance":
      return "text-purple-200 border-purple-300/40 bg-purple-300/10";
  }
}
