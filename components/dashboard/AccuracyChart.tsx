"use client";

import { Line, LineChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { DashboardMetrics } from "@/lib/blackjack/types";

export function AccuracyChart({ data }: { data: DashboardMetrics["accuracyTrend"] }) {
  const chartData = data.length ? data.map((point) => ({ ...point, accuracy: Math.round(point.accuracy * 100) })) : [{ hand: 0, accuracy: 0 }];
  return (
    <div className="glass-panel rounded-xl p-4">
      <p className="text-xs uppercase tracking-[0.2em] text-white/40">Accuracy trend</p>
      <div className="mt-4 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
            <XAxis dataKey="hand" stroke="rgba(255,255,255,0.38)" tickLine={false} axisLine={false} />
            <YAxis stroke="rgba(255,255,255,0.38)" tickLine={false} axisLine={false} domain={[0, 100]} width={40} />
            <Tooltip contentStyle={{ background: "#07110d", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 8, color: "#fff" }} />
            <Line type="monotone" dataKey="accuracy" stroke="#49b6ff" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
