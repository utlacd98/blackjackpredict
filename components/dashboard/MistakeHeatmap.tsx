"use client";

import type { DashboardMetrics } from "@/lib/blackjack/types";

export function MistakeHeatmap({ metrics }: { metrics: DashboardMetrics }) {
  const rows = Object.entries(metrics.mistakeRateByHandType);
  return (
    <div className="glass-panel rounded-xl p-4">
      <p className="text-xs uppercase tracking-[0.2em] text-white/40">Mistake heatmap</p>
      <div className="mt-4 grid gap-3">
        {rows.map(([label, rate]) => (
          <div key={label} className="grid grid-cols-[6rem_1fr_3rem] items-center gap-3">
            <span className="text-sm capitalize text-white/55">{label}</span>
            <div className="h-3 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-edge-red" style={{ width: `${Math.round(rate * 100)}%`, opacity: Math.max(0.18, rate) }} />
            </div>
            <span className="text-right text-sm font-semibold text-white">{Math.round(rate * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
