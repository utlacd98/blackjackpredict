"use client";

import { useEffect, useMemo, useState } from "react";
import { HandDisplay } from "@/components/cards/HandDisplay";
import { parseCardInput, parseDealerUpcard } from "@/lib/blackjack/cards";
import { evaluateHand } from "@/lib/blackjack/hand";
import { recommendMove } from "@/lib/blackjack/strategy";
import type { RoundResult, StrategyMove } from "@/lib/blackjack/types";
import { useBlackjackStore } from "@/lib/store";
import { FastCardInput } from "./FastCardInput";
import { RecommendationPanel } from "./RecommendationPanel";

const MOVE_SHORTCUTS: Record<string, StrategyMove> = {
  h: "hit",
  s: "stand",
  d: "double",
  p: "split",
  r: "surrender"
};

const RESULT_SHORTCUTS: Record<string, RoundResult> = {
  w: "win",
  l: "loss",
  u: "push",
  b: "blackjack"
};

export function LivePredictor() {
  const settings = useBlackjackStore((state) => state.settings);
  const addRound = useBlackjackStore((state) => state.addRound);
  const visibleCountSnapshot = useBlackjackStore((state) => state.visibleCountSnapshot);
  const [playerInput, setPlayerInput] = useState("a7");
  const [dealerInput, setDealerInput] = useState("9");
  const [visibleInput, setVisibleInput] = useState("");
  const [userMove, setUserMove] = useState<StrategyMove | undefined>();
  const [result, setResult] = useState<RoundResult | undefined>();
  const [lastSaved, setLastSaved] = useState<string | undefined>();

  const playerCards = useMemo(() => parseCardInput(playerInput).cards, [playerInput]);
  const dealerUpcard = useMemo(() => parseDealerUpcard(dealerInput), [dealerInput]);
  const visibleCards = useMemo(() => parseCardInput(visibleInput).cards, [visibleInput]);
  const countSnapshot = useMemo(
    () => (settings.rules.countingMode === "off" ? undefined : visibleCountSnapshot([...playerCards, ...(dealerUpcard ? [dealerUpcard] : []), ...visibleCards])),
    [dealerUpcard, playerCards, settings.rules.countingMode, visibleCards, visibleCountSnapshot]
  );
  const recommendation = useMemo(
    () =>
      recommendMove({
        playerCards,
        dealerUpcard,
        rules: settings.rules,
        countSnapshot,
        canSplit: evaluateHand(playerCards).isPair
      }),
    [countSnapshot, dealerUpcard, playerCards, settings.rules]
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.tagName === "INPUT" && !["Enter", "Escape"].includes(event.key)) return;
      const key = event.key.toLowerCase();
      if (MOVE_SHORTCUTS[key]) {
        setUserMove(MOVE_SHORTCUTS[key]);
        event.preventDefault();
      }
      if (RESULT_SHORTCUTS[key]) {
        setResult(RESULT_SHORTCUTS[key]);
        event.preventDefault();
      }
      if (event.key === "Escape") {
        reset();
        event.preventDefault();
      }
      if (event.key === "Backspace" && !target) {
        setPlayerInput((value) => value.trim().split(/\s+/).slice(0, -1).join(" "));
      }
      if (event.key === "Enter") {
        saveRound();
        event.preventDefault();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  function saveRound() {
    if (!playerCards.length || !dealerUpcard) return;
    const correct = userMove ? userMove === recommendation.move : undefined;
    addRound({
      mode: "live-predictor",
      playerCards,
      dealerUpcard,
      recommendedMove: recommendation.move,
      userMove,
      wasUserMoveCorrect: correct,
      betAmount: settings.defaultBet,
      result,
      netCurrencyChange: resultNet(result, settings.defaultBet),
      countSnapshot
    });
    setLastSaved(`Saved ${recommendation.title}${result ? ` / ${result}` : ""}`);
  }

  function reset() {
    setPlayerInput("");
    setDealerInput("");
    setVisibleInput("");
    setUserMove(undefined);
    setResult(undefined);
    setLastSaved(undefined);
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_24rem]">
      <section className="glass-panel rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-white/50">Train faster. Decide cleaner. Track every edge.</p>
            <h2 className="mt-1 text-2xl font-semibold text-white">Live move predictor</h2>
          </div>
          <div className="rounded-lg border border-edge-green/25 bg-edge-green/10 px-4 py-3 text-sm text-edge-green">
            {countSnapshot ? `RC ${countSnapshot.runningCount} / TC ${countSnapshot.trueCount}` : "Basic strategy"}
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <FastCardInput label="Player hand" value={playerInput} onChange={setPlayerInput} placeholder="k4, a7, 8,8" helper="Rank-only or optional suits" autoFocus />
          <FastCardInput label="Dealer upcard" value={dealerInput} onChange={setDealerInput} placeholder="a, 10, ks" helper="One upcard" />
          <FastCardInput label="Additional visible cards" value={visibleInput} onChange={setVisibleInput} placeholder="2 6 q" helper="Updates Hi-Lo when enabled" />
        </div>

        <div className="mt-8 rounded-xl border border-edge-green/15 bg-[radial-gradient(circle_at_center,rgba(30,231,138,0.12),rgba(3,7,6,0.25)_60%)] p-5">
          <div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
            <HandDisplay label="Dealer upcard" cards={dealerUpcard ? [dealerUpcard] : []} />
            <HandDisplay label="Player hand" cards={playerCards} />
          </div>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_1fr]">
          <MoveSelector value={userMove} onChange={setUserMove} />
          <ResultSelector value={result} onChange={setResult} />
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button className="rounded-lg bg-edge-green px-5 py-3 font-bold text-black shadow-glow transition hover:brightness-110" onClick={saveRound}>
            Record hand
          </button>
          <button className="rounded-lg border border-white/10 bg-white/5 px-5 py-3 font-semibold text-white/80 transition hover:bg-white/10" onClick={reset}>
            Reset
          </button>
          {lastSaved ? <span className="text-sm text-edge-green">{lastSaved}</span> : null}
        </div>
      </section>

      <RecommendationPanel recommendation={recommendation} />
    </div>
  );
}

function MoveSelector({ value, onChange }: { value?: StrategyMove; onChange: (move: StrategyMove) => void }) {
  const moves: StrategyMove[] = ["hit", "stand", "double", "split", "surrender"];
  return (
    <div className="rounded-xl border border-white/10 bg-black/20 p-4">
      <p className="text-xs uppercase tracking-[0.2em] text-white/40">Actual move</p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5 lg:grid-cols-3">
        {moves.map((move) => (
          <button
            key={move}
            onClick={() => onChange(move)}
            className={`rounded-lg border px-3 py-3 text-sm font-semibold capitalize transition ${
              value === move ? "border-edge-green bg-edge-green/15 text-edge-green" : "border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/10"
            }`}
          >
            {move}
          </button>
        ))}
      </div>
    </div>
  );
}

function ResultSelector({ value, onChange }: { value?: RoundResult; onChange: (result: RoundResult) => void }) {
  const results: RoundResult[] = ["win", "loss", "push", "blackjack", "surrender", "bust"];
  return (
    <div className="rounded-xl border border-white/10 bg-black/20 p-4">
      <p className="text-xs uppercase tracking-[0.2em] text-white/40">Round result</p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-6 lg:grid-cols-3">
        {results.map((item) => (
          <button
            key={item}
            onClick={() => onChange(item)}
            className={`rounded-lg border px-3 py-3 text-sm font-semibold capitalize transition ${
              value === item ? "border-edge-gold bg-edge-gold/15 text-edge-gold" : "border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/10"
            }`}
          >
            {item}
          </button>
        ))}
      </div>
    </div>
  );
}

function resultNet(result: RoundResult | undefined, bet: number): number {
  if (!result) return 0;
  if (result === "win") return bet;
  if (result === "blackjack") return bet * 1.5;
  if (result === "push") return 0;
  if (result === "surrender") return -bet / 2;
  return -bet;
}
