"use client";

import { useEffect, useState } from "react";
import { HandDisplay } from "@/components/cards/HandDisplay";
import { generateTrainerScenario } from "@/lib/blackjack/simulator";
import { recommendMove } from "@/lib/blackjack/strategy";
import type { StrategyMove, TrainerScenario } from "@/lib/blackjack/types";
import { moveColor, useBlackjackStore } from "@/lib/store";
import { RecommendationPanel } from "@/components/predictor/RecommendationPanel";

const MOVES: StrategyMove[] = ["hit", "stand", "double", "split", "surrender"];

export function TrainerTable() {
  const settings = useBlackjackStore((state) => state.settings);
  const setSettings = useBlackjackStore((state) => state.setSettings);
  const addRound = useBlackjackStore((state) => state.addRound);
  const recordTrainerDecision = useBlackjackStore((state) => state.recordTrainerDecision);
  const stats = useBlackjackStore((state) => state.trainerStats);
  const [scenario, setScenario] = useState<TrainerScenario>(() => createInitialScenario(settings));
  const [startedAt, setStartedAt] = useState(() => performance.now());
  const [answer, setAnswer] = useState<StrategyMove | undefined>();
  const [speedMode, setSpeedMode] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const elapsed = useElapsed(startedAt, answer === undefined);
  const accuracy = stats.attempts ? Math.round((stats.correct / stats.attempts) * 100) : 0;
  const avgMs = stats.attempts ? Math.round(stats.totalDecisionTimeMs / stats.attempts) : 0;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const move = MOVES.find((item) => item[0] === key);
      if (move && !answer) {
        submit(move);
        event.preventDefault();
      }
      if (event.key === " ") {
        setRevealed((value) => !value);
        event.preventDefault();
      }
      if (event.key === "Enter" && answer) {
        nextScenario();
        event.preventDefault();
      }
      if (event.key === "Escape") {
        nextScenario();
        event.preventDefault();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  function nextScenario() {
    setScenario(generateTrainerScenario(settings.trainerDifficulty, settings.rules));
    setStartedAt(performance.now());
    setAnswer(undefined);
    setRevealed(false);
  }

  function submit(move: StrategyMove) {
    if (answer) return;
    const decisionTimeMs = Math.round(performance.now() - startedAt);
    const correct = move === scenario.recommendation.move;
    setAnswer(move);
    recordTrainerDecision(correct, decisionTimeMs, `${scenario.recommendation.handLabel} vs ${scenario.dealerUpcard.rank}`);
    addRound({
      mode: "trainer",
      playerCards: scenario.playerCards,
      dealerUpcard: scenario.dealerUpcard,
      recommendedMove: scenario.recommendation.move,
      userMove: move,
      wasUserMoveCorrect: correct,
      decisionTimeMs,
      betAmount: 0,
      result: correct ? "win" : "loss",
      netCurrencyChange: 0
    });
    if (speedMode) {
      window.setTimeout(nextScenario, correct ? 650 : 1100);
    }
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_24rem]">
      <section className="glass-panel rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-white/50">Timed decision drills</p>
            <h2 className="mt-1 text-2xl font-semibold text-white">Trainer table</h2>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Stat label="Accuracy" value={`${accuracy}%`} tone="green" />
            <Stat label="Avg time" value={avgMs ? `${(avgMs / 1000).toFixed(1)}s` : "0.0s"} tone="blue" />
            <Stat label="Streak" value={String(stats.dailyStreak)} tone="gold" />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <select
            className="rounded-lg border border-white/10 bg-black/35 px-3 py-2 text-sm text-white outline-none focus:border-edge-green/50"
            value={settings.trainerDifficulty}
            onChange={(event) => {
              setSettings({ trainerDifficulty: event.target.value as typeof settings.trainerDifficulty });
              window.setTimeout(nextScenario, 0);
            }}
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
            <option value="expert">Expert</option>
          </select>
          <button
            className={`rounded-lg border px-3 py-2 text-sm font-semibold ${speedMode ? "border-edge-green bg-edge-green/15 text-edge-green" : "border-white/10 bg-white/5 text-white/70"}`}
            onClick={() => setSpeedMode((value) => !value)}
          >
            Speed mode
          </button>
          <button
            className={`rounded-lg border px-3 py-2 text-sm font-semibold ${revealed ? "border-edge-gold bg-edge-gold/15 text-edge-gold" : "border-white/10 bg-white/5 text-white/70"}`}
            onClick={() => setRevealed((value) => !value)}
          >
            Study reveal
          </button>
        </div>

        <div className="mt-6 rounded-xl border border-edge-green/15 bg-[radial-gradient(circle_at_center,rgba(30,231,138,0.12),rgba(3,7,6,0.32)_62%)] p-5">
          <div className="mx-auto max-w-4xl">
            <HandDisplay label="Dealer upcard" cards={[scenario.dealerUpcard]} />
            <div className="my-8 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
            <HandDisplay label="Player hand" cards={scenario.playerCards} />
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-xs uppercase tracking-[0.2em] text-white/40">Choose move</p>
            <div className="h-2 w-44 overflow-hidden rounded-full bg-white/10">
              <div className="h-full bg-edge-green transition-all" style={{ width: `${Math.max(0, 100 - elapsed / 60)}%` }} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {MOVES.map((move) => (
              <button
                key={move}
                disabled={Boolean(answer)}
                onClick={() => submit(move)}
                className={`rounded-xl border px-4 py-4 text-base font-black uppercase transition disabled:cursor-not-allowed ${
                  answer === move
                    ? answer === scenario.recommendation.move
                      ? "border-edge-green bg-edge-green/20 text-edge-green"
                      : "border-edge-red bg-edge-red/15 text-edge-red"
                    : "border-white/10 bg-white/[0.045] text-white/80 hover:border-edge-green/35 hover:text-edge-green"
                }`}
              >
                {move}
              </button>
            ))}
          </div>
        </div>

        {answer ? (
          <div className="mt-5 rounded-xl border border-white/10 bg-black/25 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className={answer === scenario.recommendation.move ? "font-semibold text-edge-green" : "font-semibold text-edge-red"}>
                {answer === scenario.recommendation.move ? "Correct" : `Missed: ${scenario.recommendation.title}`}
              </p>
              <p className="text-sm text-white/50">{(Math.round(performance.now() - startedAt) / 1000).toFixed(2)}s decision</p>
              <button className="rounded-lg bg-edge-green px-4 py-2 font-bold text-black" onClick={nextScenario}>
                Next hand
              </button>
            </div>
            {!speedMode ? <p className="mt-3 text-sm leading-6 text-white/55">{scenario.recommendation.why}</p> : null}
          </div>
        ) : null}
      </section>

      <aside className="space-y-4">
        <div className={`rounded-xl border p-4 ${moveColor(scenario.recommendation.move)} ${revealed ? "opacity-100" : "opacity-70"}`}>
          <p className="text-xs uppercase tracking-[0.2em]">Answer</p>
          <p className="mt-2 text-3xl font-black">{revealed || answer ? scenario.recommendation.title : "Hidden"}</p>
        </div>
        {(revealed || answer) && !speedMode ? <RecommendationPanel recommendation={scenario.recommendation} /> : null}
      </aside>
    </div>
  );
}

function createInitialScenario(settings: ReturnType<typeof useBlackjackStore.getState>["settings"]): TrainerScenario {
  const playerCards = [{ rank: "10" }, { rank: "6" }] satisfies TrainerScenario["playerCards"];
  const dealerUpcard = { rank: "10" } satisfies TrainerScenario["dealerUpcard"];
  return {
    id: "initial-trainer-scenario",
    difficulty: settings.trainerDifficulty,
    playerCards,
    dealerUpcard,
    recommendation: recommendMove({ playerCards, dealerUpcard, rules: settings.rules }),
    createdAt: "1970-01-01T00:00:00.000Z"
  };
}

function useElapsed(startedAt: number, active: boolean) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!active) return;
    const interval = window.setInterval(() => setElapsed(performance.now() - startedAt), 100);
    return () => window.clearInterval(interval);
  }, [active, startedAt]);
  return elapsed;
}

function Stat({ label, value, tone }: { label: string; value: string; tone: "green" | "blue" | "gold" }) {
  const color = tone === "green" ? "text-edge-green" : tone === "blue" ? "text-edge-blue" : "text-edge-gold";
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.045] px-3 py-2">
      <p className="text-[0.65rem] uppercase tracking-[0.16em] text-white/35">{label}</p>
      <p className={`mt-1 text-sm font-bold ${color}`}>{value}</p>
    </div>
  );
}
