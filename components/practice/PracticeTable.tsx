"use client";

import { useMemo, useState } from "react";
import { HandDisplay } from "@/components/cards/HandDisplay";
import { evaluateHand } from "@/lib/blackjack/hand";
import { createShoe, drawCard, playDealerHand, settleRound, shouldShuffleShoe, type ShoeState } from "@/lib/blackjack/simulator";
import { recommendMove } from "@/lib/blackjack/strategy";
import type { Card } from "@/lib/blackjack/types";
import { useBlackjackStore } from "@/lib/store";

type Phase = "betting" | "player" | "dealer" | "complete";

interface PlayerHandState {
  cards: Card[];
  bet: number;
  doubled?: boolean;
  surrendered?: boolean;
}

export function PracticeTable() {
  const settings = useBlackjackStore((state) => state.settings);
  const addRound = useBlackjackStore((state) => state.addRound);
  const [shoe, setShoe] = useState<ShoeState>(() => createShoe(settings.rules.deckCount));
  const [phase, setPhase] = useState<Phase>("betting");
  const [bet, setBet] = useState(settings.defaultBet);
  const [dealerHand, setDealerHand] = useState<Card[]>([]);
  const [hands, setHands] = useState<PlayerHandState[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [message, setMessage] = useState("Place a practice bet and deal.");

  const activeHand = hands[activeIndex];
  const dealerUpcard = dealerHand[0];
  const recommendation = useMemo(
    () =>
      activeHand && dealerUpcard
        ? recommendMove({
            playerCards: activeHand.cards,
            dealerUpcard,
            rules: settings.rules,
            canSplit: evaluateHand(activeHand.cards).isPair,
            canDouble: activeHand.cards.length === 2
          })
        : undefined,
    [activeHand, dealerUpcard, settings.rules]
  );

  function freshShoeIfNeeded(current: ShoeState) {
    return shouldShuffleShoe(current, settings.rules) ? createShoe(settings.rules.deckCount) : { cards: [...current.cards], seenCards: [...current.seenCards] };
  }

  function deal() {
    const nextShoe = freshShoeIfNeeded(shoe);
    const player: Card[] = [drawCard(nextShoe), drawCard(nextShoe)];
    const dealer: Card[] = [drawCard(nextShoe), drawCard(nextShoe)];
    setShoe(nextShoe);
    setHands([{ cards: player, bet }]);
    setDealerHand(dealer);
    setActiveIndex(0);
    setPhase("player");
    setMessage("Make the player decision.");
  }

  function updateActiveHand(updater: (hand: PlayerHandState, nextShoe: ShoeState) => PlayerHandState) {
    const nextShoe = { cards: [...shoe.cards], seenCards: [...shoe.seenCards] };
    setHands((current) =>
      current.map((hand, index) => {
        if (index !== activeIndex) return hand;
        return updater(hand, nextShoe);
      })
    );
    setShoe(nextShoe);
  }

  function hit() {
    updateActiveHand((hand, nextShoe) => {
      const updated = { ...hand, cards: [...hand.cards, drawCard(nextShoe)] };
      if (evaluateHand(updated.cards).isBust) window.setTimeout(advanceHand, 150);
      return updated;
    });
  }

  function stand() {
    advanceHand();
  }

  function double() {
    updateActiveHand((hand, nextShoe) => ({ ...hand, bet: hand.bet * 2, doubled: true, cards: [...hand.cards, drawCard(nextShoe)] }));
    window.setTimeout(advanceHand, 150);
  }

  function surrender() {
    updateActiveHand((hand) => ({ ...hand, surrendered: true }));
    window.setTimeout(advanceHand, 150);
  }

  function split() {
    if (!activeHand || !evaluateHand(activeHand.cards).isPair) return;
    const nextShoe = { cards: [...shoe.cards], seenCards: [...shoe.seenCards] };
    const [first, second] = activeHand.cards;
    const splitHands = [
      { cards: [first, drawCard(nextShoe)], bet: activeHand.bet },
      { cards: [second, drawCard(nextShoe)], bet: activeHand.bet }
    ];
    setHands((current) => [...current.slice(0, activeIndex), ...splitHands, ...current.slice(activeIndex + 1)]);
    setShoe(nextShoe);
    setMessage("Split hand created.");
  }

  function advanceHand() {
    if (activeIndex < hands.length - 1) {
      setActiveIndex((index) => index + 1);
      return;
    }
    finishDealer();
  }

  function finishDealer() {
    const nextShoe = { cards: [...shoe.cards], seenCards: [...shoe.seenCards] };
    const finalDealer = playDealerHand(nextShoe, dealerHand, settings.rules);
    setShoe(nextShoe);
    setDealerHand(finalDealer);
    setPhase("complete");
    let totalNet = 0;
    for (const hand of hands) {
      const settlement = settleRound(hand.cards, finalDealer, hand.bet, settings.rules, { surrendered: hand.surrendered, doubled: false });
      totalNet += settlement.net;
      const rec = dealerUpcard
        ? recommendMove({
            playerCards: hand.cards.slice(0, 2),
            dealerUpcard,
            rules: settings.rules,
            canSplit: evaluateHand(hand.cards.slice(0, 2)).isPair
          })
        : undefined;
      if (rec && dealerUpcard) {
        addRound({
          mode: "practice-table",
          playerCards: hand.cards,
          dealerUpcard,
          dealerFinalHand: finalDealer,
          recommendedMove: rec.move,
          userMove: hand.surrendered ? "surrender" : hand.doubled ? "double" : undefined,
          betAmount: hand.bet,
          result: settlement.result,
          netCurrencyChange: settlement.net
        });
      }
    }
    setMessage(totalNet >= 0 ? `Round complete: +${totalNet}` : `Round complete: ${totalNet}`);
  }

  function newRound() {
    setPhase("betting");
    setHands([]);
    setDealerHand([]);
    setActiveIndex(0);
    setMessage("Place a practice bet and deal.");
  }

  const showRecommendation =
    recommendation &&
    (settings.recommendationVisibility === "always" || (settings.recommendationVisibility === "after-decision" && phase !== "player"));

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_22rem]">
      <section className="glass-panel rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-white/50">Virtual currency practice only</p>
            <h2 className="mt-1 text-2xl font-semibold text-white">Practice table</h2>
          </div>
          <div className="rounded-lg border border-edge-gold/25 bg-edge-gold/10 px-4 py-3 text-right">
            <p className="text-xs uppercase tracking-[0.18em] text-edge-gold/75">Bankroll</p>
            <p className="text-xl font-black text-edge-gold">{Math.round(settings.currentBankroll).toLocaleString()}</p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/30 px-3 py-2">
            <span className="text-sm text-white/50">Bet</span>
            <input
              type="number"
              min={1}
              value={bet}
              onChange={(event) => setBet(Number(event.target.value))}
              className="w-24 bg-transparent text-right font-bold text-white outline-none"
              disabled={phase !== "betting"}
            />
          </label>
          {phase === "betting" ? (
            <button className="rounded-lg bg-edge-green px-5 py-3 font-bold text-black shadow-glow" onClick={deal}>
              Deal
            </button>
          ) : (
            <button className="rounded-lg border border-white/10 bg-white/5 px-5 py-3 font-semibold text-white/75" onClick={newRound}>
              New round
            </button>
          )}
          <span className="text-sm text-white/50">{message}</span>
        </div>

        <div className="mt-6 rounded-2xl border border-edge-green/15 bg-[radial-gradient(circle_at_center,rgba(30,231,138,0.13),rgba(3,7,6,0.34)_62%)] p-5">
          <HandDisplay label="Dealer" cards={dealerHand} hideSecondCard={phase === "player"} />
          <div className="my-8 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          <div className="grid gap-5">
            {hands.length ? (
              hands.map((hand, index) => (
                <div key={index} className={`rounded-xl border p-4 ${index === activeIndex && phase === "player" ? "border-edge-green/45 bg-edge-green/10" : "border-white/10 bg-black/20"}`}>
                  <HandDisplay label={`Player hand ${hands.length > 1 ? index + 1 : ""} / bet ${hand.bet}`} cards={hand.cards} compact />
                </div>
              ))
            ) : (
              <div className="grid min-h-36 place-items-center rounded-xl border border-dashed border-white/15 bg-black/20 text-white/40">Table waiting for deal</div>
            )}
          </div>
        </div>

        {phase === "player" && activeHand ? (
          <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-5">
            <ActionButton label="Hit" onClick={hit} />
            <ActionButton label="Stand" onClick={stand} />
            <ActionButton label="Double" onClick={double} disabled={activeHand.cards.length !== 2} />
            <ActionButton label="Split" onClick={split} disabled={!evaluateHand(activeHand.cards).isPair} />
            <ActionButton label="Surrender" onClick={surrender} disabled={settings.rules.surrenderAllowed === "none" || activeHand.cards.length !== 2} danger />
          </div>
        ) : null}
      </section>

      <aside className="space-y-4">
        <div className="glass-panel rounded-xl p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-white/40">Shoe</p>
          <p className="mt-2 text-2xl font-black text-white">{shoe.cards.length}</p>
          <p className="mt-1 text-sm text-white/50">cards remaining</p>
        </div>
        {showRecommendation ? (
          <div className="glass-panel rounded-xl p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-white/40">Recommended move</p>
            <p className="mt-2 text-3xl font-black text-edge-green">{recommendation.title}</p>
            <p className="mt-3 text-sm leading-6 text-white/50">{recommendation.why}</p>
          </div>
        ) : (
          <div className="glass-panel rounded-xl p-4 text-sm leading-6 text-white/55">Recommendation display follows the visibility setting.</div>
        )}
      </aside>
    </div>
  );
}

function ActionButton({ label, onClick, disabled, danger }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`rounded-xl border px-4 py-4 font-black uppercase transition disabled:cursor-not-allowed disabled:opacity-40 ${
        danger ? "border-edge-red/35 bg-edge-red/10 text-edge-red" : "border-edge-green/25 bg-edge-green/10 text-edge-green hover:bg-edge-green/20"
      }`}
    >
      {label}
    </button>
  );
}
