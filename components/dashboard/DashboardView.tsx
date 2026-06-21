"use client";

import { AccuracyChart } from "./AccuracyChart";
import { BankrollChart } from "./BankrollChart";
import { MetricCard } from "./MetricCard";
import { MistakeHeatmap } from "./MistakeHeatmap";
import { useBlackjackStore, useDashboardMetrics } from "@/lib/store";
import { cardsToString } from "@/lib/blackjack/cards";

export function DashboardView() {
  const metrics = useDashboardMetrics();
  const rounds = useBlackjackStore((state) => state.rounds);
  const deleteRound = useBlackjackStore((state) => state.deleteRound);
  const settings = useBlackjackStore((state) => state.settings);
  const currency = settings.currencyName === "Custom" ? settings.customCurrencyName : settings.currencyName;

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Hands played" value={metrics.totalHands.toLocaleString()} hint="All logged modes" />
        <MetricCard label="Win rate" value={`${Math.round(metrics.winRate * 100)}%`} hint={`${metrics.wins}W / ${metrics.losses}L / ${metrics.pushes}P`} tone="blue" />
        <MetricCard label="Net" value={`${metrics.netProfit >= 0 ? "+" : ""}${Math.round(metrics.netProfit)}`} hint={currency} tone={metrics.netProfit >= 0 ? "green" : "red"} />
        <MetricCard label="Accuracy" value={`${Math.round(metrics.accuracy * 100)}%`} hint="Versus recommendation" tone="gold" />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <BankrollChart data={metrics.bankrollSeries} />
        <AccuracyChart data={metrics.accuracyTrend} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <MistakeHeatmap metrics={metrics} />
        <div className="glass-panel rounded-xl p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-white/40">Patterns & insights</p>
          <div className="mt-4 space-y-3">
            {metrics.insights.map((insight) => (
              <p key={insight} className="rounded-lg border border-white/10 bg-black/20 p-3 text-sm leading-6 text-white/55">
                {insight}
              </p>
            ))}
          </div>
        </div>
      </div>

      <div className="glass-panel rounded-xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs uppercase tracking-[0.2em] text-white/40">Recent sessions</p>
          <p className="text-sm text-white/45">{rounds.length} stored rounds</p>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs uppercase tracking-[0.16em] text-white/40">
                <th className="py-3 pr-4 font-medium">Time</th>
                <th className="py-3 pr-4 font-medium">Mode</th>
                <th className="py-3 pr-4 font-medium">Hand</th>
                <th className="py-3 pr-4 font-medium">Dealer</th>
                <th className="py-3 pr-4 font-medium">Rec</th>
                <th className="py-3 pr-4 font-medium">Result</th>
                <th className="py-3 pr-4 text-right font-medium">Net</th>
                <th className="py-3 text-right font-medium">Edit</th>
              </tr>
            </thead>
            <tbody>
              {metrics.recentRounds.map((round) => (
                <tr key={round.id} className="border-b border-white/5 text-white/70">
                  <td className="py-3 pr-4">{new Date(round.timestamp).toLocaleString()}</td>
                  <td className="py-3 pr-4 capitalize">{round.mode.replace("-", " ")}</td>
                  <td className="py-3 pr-4 font-semibold text-white">{cardsToString(round.playerCards)}</td>
                  <td className="py-3 pr-4">{round.dealerUpcard?.rank ?? "-"}</td>
                  <td className="py-3 pr-4 capitalize">{round.recommendedMove}</td>
                  <td className="py-3 pr-4 capitalize">{round.result ?? "-"}</td>
                  <td className={`py-3 pr-4 text-right font-semibold ${round.netCurrencyChange >= 0 ? "text-edge-green" : "text-edge-red"}`}>
                    {round.netCurrencyChange >= 0 ? "+" : ""}
                    {round.netCurrencyChange}
                  </td>
                  <td className="py-3 text-right">
                    <button className="rounded border border-white/10 px-3 py-1 text-xs text-white/50 hover:text-edge-red" onClick={() => deleteRound(round.id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {!metrics.recentRounds.length ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-white/40">
                    No rounds yet. Use Live Predictor, Trainer, or Practice Table to start tracking.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <DealerTable metrics={metrics} />
        <PlayerTotalTable metrics={metrics} />
      </div>
    </div>
  );
}

function DealerTable({ metrics }: { metrics: ReturnType<typeof useDashboardMetrics> }) {
  return (
    <div className="glass-panel rounded-xl p-4">
      <p className="text-xs uppercase tracking-[0.2em] text-white/40">Performance by dealer upcard</p>
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-5">
        {metrics.dealerPerformance.map((item) => (
          <div key={item.dealer} className="rounded-lg border border-white/10 bg-black/20 p-3">
            <p className="text-lg font-black text-white">{item.dealer}</p>
            <p className="text-xs text-white/45">{item.hands} hands</p>
            <p className={item.net >= 0 ? "mt-2 text-sm font-semibold text-edge-green" : "mt-2 text-sm font-semibold text-edge-red"}>{Math.round(item.winRate * 100)}% win</p>
          </div>
        ))}
        {!metrics.dealerPerformance.length ? <p className="text-sm text-white/40">No dealer data yet.</p> : null}
      </div>
    </div>
  );
}

function PlayerTotalTable({ metrics }: { metrics: ReturnType<typeof useDashboardMetrics> }) {
  return (
    <div className="glass-panel rounded-xl p-4">
      <p className="text-xs uppercase tracking-[0.2em] text-white/40">Performance by player total</p>
      <div className="mt-4 space-y-2">
        {metrics.playerTotalPerformance.map((item) => (
          <div key={item.total} className="grid grid-cols-[1fr_4rem_4rem] items-center gap-3 rounded-lg border border-white/10 bg-black/20 p-3 text-sm">
            <span className="font-semibold text-white">{item.total}</span>
            <span className="text-white/50">{item.hands}x</span>
            <span className={item.accuracy >= 0.8 ? "text-edge-green" : "text-edge-gold"}>{Math.round(item.accuracy * 100)}%</span>
          </div>
        ))}
        {!metrics.playerTotalPerformance.length ? <p className="text-sm text-white/40">No player-total data yet.</p> : null}
      </div>
    </div>
  );
}
