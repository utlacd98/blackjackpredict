"use client";

import { parseCardInput } from "@/lib/blackjack/cards";
import { PlayingCard } from "@/components/cards/PlayingCard";

export function FastCardInput({
  label,
  value,
  onChange,
  placeholder,
  helper,
  autoFocus = false
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  helper?: string;
  autoFocus?: boolean;
}) {
  const parsed = parseCardInput(value);

  return (
    <label className="block">
      <span className="mb-2 flex items-center justify-between gap-3">
        <span className="text-xs uppercase tracking-[0.2em] text-white/50">{label}</span>
        {parsed.errors.length ? <span className="text-xs text-edge-red">{parsed.errors[0]}</span> : null}
      </span>
      <input
        autoFocus={autoFocus}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-white/10 bg-black/35 px-4 py-3 text-base font-semibold text-white outline-none transition placeholder:text-white/25 focus:border-edge-green/50 focus:shadow-glow"
      />
      <span className="mt-2 flex min-h-10 items-center gap-2 overflow-x-auto text-xs text-white/40">
        {parsed.cards.length ? parsed.cards.map((card, index) => <PlayingCard key={`${card.rank}-${card.suit ?? "x"}-${index}`} card={card} compact />) : helper}
      </span>
    </label>
  );
}
