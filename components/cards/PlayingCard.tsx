import type { Card, Rank, Suit } from "@/lib/blackjack/types";

const SUIT_SYMBOLS: Record<Suit, string> = {
  S: "♠",
  H: "♥",
  D: "♦",
  C: "♣"
};

export function PlayingCard({ card, compact = false, hidden = false }: { card?: Card; compact?: boolean; hidden?: boolean }) {
  const red = card?.suit === "H" || card?.suit === "D";
  const size = compact ? "h-20 w-14 text-xl" : "h-28 w-20 text-2xl sm:h-32 sm:w-24 sm:text-3xl";

  if (hidden || !card) {
    return (
      <div className={`${size} grid shrink-0 place-items-center rounded-lg border border-edge-green/25 bg-[linear-gradient(135deg,#10251c,#08100d)] shadow-glow`}>
        <div className="h-10 w-7 rounded border border-edge-green/30 bg-edge-green/10" />
      </div>
    );
  }

  return (
    <div
      className={`${size} relative shrink-0 rounded-lg border border-white/20 bg-white text-slate-950 shadow-xl shadow-black/35 transition hover:-translate-y-1 ${
        red ? "text-red-600" : "text-slate-950"
      }`}
    >
      <div className="absolute left-2 top-2 text-left text-[0.72em] font-bold leading-none">
        <div>{displayRank(card.rank)}</div>
        <div>{card.suit ? SUIT_SYMBOLS[card.suit] : ""}</div>
      </div>
      <div className="grid h-full place-items-center font-black">
        <span>{displayRank(card.rank)}</span>
      </div>
      {card.suit ? (
        <div className="absolute bottom-2 right-2 rotate-180 text-left text-[0.72em] font-bold leading-none">
          <div>{displayRank(card.rank)}</div>
          <div>{SUIT_SYMBOLS[card.suit]}</div>
        </div>
      ) : null}
    </div>
  );
}

function displayRank(rank: Rank): string {
  return rank === "10" ? "10" : rank;
}
