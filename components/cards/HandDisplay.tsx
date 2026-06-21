import { evaluateHand } from "@/lib/blackjack/hand";
import type { Card } from "@/lib/blackjack/types";
import { PlayingCard } from "./PlayingCard";

export function HandDisplay({
  cards,
  label,
  hideSecondCard = false,
  compact = false
}: {
  cards: Card[];
  label: string;
  hideSecondCard?: boolean;
  compact?: boolean;
}) {
  const evaluation = evaluateHand(cards);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-xs uppercase tracking-[0.2em] text-white/40">{label}</p>
        <p className={`text-sm font-semibold ${evaluation.isBust ? "text-edge-red" : evaluation.isBlackjack ? "text-edge-gold" : "text-white/80"}`}>
          {cards.length ? evaluation.label : "No cards"}
        </p>
      </div>
      <div className="flex min-h-24 flex-wrap items-center gap-3">
        {cards.length ? (
          cards.map((card, index) => <PlayingCard key={`${card.rank}-${card.suit ?? "x"}-${index}`} card={card} compact={compact} hidden={hideSecondCard && index === 1} />)
        ) : (
          <div className="grid h-28 min-w-48 place-items-center rounded-lg border border-dashed border-white/15 bg-white/[0.03] text-sm text-white/40">Awaiting cards</div>
        )}
      </div>
    </div>
  );
}
