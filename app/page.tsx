"use client";

import { BarChart3, Gauge, Landmark, Target } from "lucide-react";
import Link from "next/link";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { cardsToString } from "@/lib/blackjack/cards";
import { useBlackjackStore, useDashboardMetrics } from "@/lib/store";

const ACTIONS = [
  { href: "/predictor", label: "Start Live Predictor", icon: Gauge, tone: "green" },
  { href: "/trainer", label: "Start Trainer Drill", icon: Target, tone: "blue" },
  { href: "/practice", label: "Practice Table", icon: Landmark, tone: "gold" },
  { href: "/dashboard", label: "View Dashboard", icon: BarChart3, tone: "red" }
];

export default function HomePage() {
  const metrics = useDashboardMetrics();
  const settings = useBlackjackStore((state) => state.settings);
  const recent = metrics.recentRounds[0];
  const currency = settings.currencyName === "Custom" ? settings.customCurrencyName : settings.currencyName;

  return (
    <div className="space-y-5">
      <section className="glass-panel overflow-hidden rounded-xl p-6 md:p-8">
        <div className="grid gap-8 xl:grid-cols-[1fr_24rem]">
          <div>
            <p className="text-base text-edge-green">Train faster. Decide cleaner. Track every edge.</p>
            <h2 className="mt-3 max-w-3xl text-4xl font-black tracking-normal text-white md:text-6xl">Blackjack Edge Trainer</h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-white/50">
              A local-first blackjack cockpit for fast card entry, basic-strategy recommendations, timed drills, simulated practice, and honest performance analytics.
            </p>
            <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {ACTIONS.map((action) => {
                const Icon = action.icon;
                return (
                  <Link key={action.href} href={action.href} className="group rounded-xl border border-white/10 bg-black/25 p-4 transition hover:-translate-y-1 hover:border-edge-green/35 hover:bg-edge-green/10">
                    <Icon className="h-6 w-6 text-edge-green transition group-hover:scale-110" />
                    <p className="mt-4 text-sm font-bold text-white">{action.label}</p>
                  </Link>
                );
              })}
            </div>
          </div>
          <div className="rounded-2xl border border-edge-green/20 bg-[radial-gradient(circle_at_center,rgba(30,231,138,0.16),rgba(3,7,6,0.35)_62%)] p-5">
            <p className="text-xs uppercase tracking-[0.2em] text-white/40">Command snapshot</p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <MiniStat label="Bankroll" value={`${Math.round(settings.currentBankroll).toLocaleString()} ${currency}`} />
              <MiniStat label="Hands" value={metrics.totalHands.toLocaleString()} />
              <MiniStat label="Accuracy" value={`${Math.round(metrics.accuracy * 100)}%`} />
              <MiniStat label="Net" value={`${metrics.netProfit >= 0 ? "+" : ""}${Math.round(metrics.netProfit)}`} />
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        <MetricCard label="Current bankroll" value={Math.round(settings.currentBankroll).toLocaleString()} hint={currency} />
        <MetricCard label="Accuracy" value={`${Math.round(metrics.accuracy * 100)}%`} hint="Strategy agreement" tone="blue" />
        <MetricCard label="Hands played" value={metrics.totalHands.toLocaleString()} hint="Predictor, trainer, practice" tone="gold" />
      </div>

      <section className="glass-panel rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-white/40">Recent session summary</p>
            <h3 className="mt-2 text-xl font-semibold text-white">{recent ? `${recent.mode.replace("-", " ")} hand` : "No rounds logged yet"}</h3>
          </div>
          <Link href="/dashboard" className="rounded-lg border border-edge-green/35 bg-edge-green/10 px-4 py-2 font-semibold text-edge-green">
            Open dashboard
          </Link>
        </div>
        {recent ? (
          <div className="mt-5 grid gap-3 md:grid-cols-5">
            <Summary label="Player" value={cardsToString(recent.playerCards)} />
            <Summary label="Dealer" value={recent.dealerUpcard?.rank ?? "-"} />
            <Summary label="Recommended" value={recent.recommendedMove} />
            <Summary label="Result" value={recent.result ?? "-"} />
            <Summary label="Net" value={`${recent.netCurrencyChange >= 0 ? "+" : ""}${recent.netCurrencyChange}`} />
          </div>
        ) : (
          <p className="mt-4 text-sm leading-6 text-white/55">Start with Live Predictor for fast manual entry or Trainer Mode for timed decision drills.</p>
        )}
      </section>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/25 p-3">
      <p className="text-[0.68rem] uppercase tracking-[0.16em] text-white/40">{label}</p>
      <p className="mt-2 text-lg font-black text-white">{value}</p>
    </div>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/20 p-3">
      <p className="text-[0.68rem] uppercase tracking-[0.16em] text-white/40">{label}</p>
      <p className="mt-2 truncate text-sm font-semibold capitalize text-white">{value}</p>
    </div>
  );
}
