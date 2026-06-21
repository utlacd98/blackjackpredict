const HARD_ROWS = [
  ["17+", "Stand", "Protect made totals."],
  ["13-16 vs 2-6", "Stand", "Dealer is under bust pressure."],
  ["12 vs 4-6", "Stand", "Narrow stand zone against weak upcards."],
  ["10-11", "Double", "Press advantage against weaker dealer cards."],
  ["8 or less", "Hit", "Hand needs improvement."]
];

const SOFT_ROWS = [
  ["A,8 / A,9", "Usually stand", "Soft made totals keep bust risk low."],
  ["A,7", "Double 3-6, stand 2/7/8, hit 9-A", "Dealer pressure determines aggression."],
  ["A,2-A,6", "Double selected weak upcards", "Otherwise hit to improve."]
];

const PAIR_ROWS = [
  ["A,A and 8,8", "Split", "Create stronger independent hands."],
  ["10-value pairs", "Stand", "Twenty is too strong to break."],
  ["5,5", "Double as hard 10", "Do not split fives."],
  ["9,9", "Split selected upcards", "Stand against 7, 10, A."]
];

export default function StrategyPage() {
  return (
    <div className="space-y-5">
      <section className="glass-panel rounded-xl p-6">
        <p className="text-sm text-edge-green">Basic strategy education</p>
        <h2 className="mt-2 text-3xl font-black text-white">Why the trainer uses basic strategy</h2>
        <p className="mt-4 max-w-3xl text-base leading-7 text-white/50">
          Blackjack decisions are evaluated by long-run expected value, not by streaks or recent outcomes. Basic strategy is the mathematically derived baseline for a rule set. Count-aware notes can flag a small set of legitimate Hi-Lo deviations, but they still do not predict the next card.
        </p>
      </section>

      <div className="grid gap-5 xl:grid-cols-3">
        <StrategyTable title="Hard totals" rows={HARD_ROWS} />
        <StrategyTable title="Soft totals" rows={SOFT_ROWS} />
        <StrategyTable title="Pairs" rows={PAIR_ROWS} />
      </div>

      <section className="glass-panel rounded-xl p-5">
        <p className="text-xs uppercase tracking-[0.2em] text-white/40">Dealer upcard pressure</p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <Note title="Weak upcards 2-6" body="Dealer bust pressure lets you stand more often and double favorable totals." />
          <Note title="Neutral 7-9" body="Player totals need more improvement; soft and double rules matter." />
          <Note title="Strong 10-A" body="You need stronger made hands. Surrender and count notes appear in the toughest spots." />
        </div>
      </section>

      <section className="glass-panel rounded-xl p-5">
        <p className="text-xs uppercase tracking-[0.2em] text-white/40">Rule impact notes</p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <RuleNote text="Dealer hits soft 17 increases dealer strength, changing some doubles and surrender decisions." />
          <RuleNote text="Double after split improves the value of splitting small pairs against weak dealer cards." />
          <RuleNote text="Late surrender can reduce losses on hard 15/16 against strong upcards." />
          <RuleNote text="6:5 blackjack payout is materially worse for the player than 3:2." />
        </div>
      </section>

      <section className="rounded-xl border border-edge-gold/25 bg-edge-gold/10 p-5">
        <h3 className="text-lg font-semibold text-edge-gold">Variance disclaimer</h3>
        <p className="mt-2 text-sm leading-6 text-white/55">
          Patterns do not guarantee future cards. The dashboard is for finding decision leaks, bankroll swings, and practice trends, not for claiming random outcomes are predictable.
        </p>
      </section>
    </div>
  );
}

function StrategyTable({ title, rows }: { title: string; rows: string[][] }) {
  return (
    <section className="glass-panel rounded-xl p-5">
      <h3 className="text-lg font-semibold text-white">{title}</h3>
      <div className="mt-4 space-y-3">
        {rows.map(([spot, move, note]) => (
          <div key={spot} className="rounded-lg border border-white/10 bg-black/20 p-3">
            <div className="flex items-start justify-between gap-3">
              <p className="font-semibold text-white">{spot}</p>
              <p className="text-sm font-bold text-edge-green">{move}</p>
            </div>
            <p className="mt-2 text-sm leading-5 text-white/55">{note}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Note({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/20 p-4">
      <h3 className="font-semibold text-white">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-white/50">{body}</p>
    </div>
  );
}

function RuleNote({ text }: { text: string }) {
  return <p className="rounded-lg border border-white/10 bg-black/20 p-3 text-sm leading-6 text-white/50">{text}</p>;
}
