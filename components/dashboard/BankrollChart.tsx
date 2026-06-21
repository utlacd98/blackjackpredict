"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { DashboardMetrics } from "@/lib/blackjack/types";

export function BankrollChart({ data }: { data: DashboardMetrics["bankrollSeries"] }) {
  const chartData = data.length ? data : [{ hand: 0, balance: 0, timestamp: "" }];
  return (
    <div className="glass-panel rounded-xl p-4">
      <p className="text-xs uppercase tracking-[0.2em] text-white/40">Bankroll over time</p>
      <div className="mt-4 h-72">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="bankroll" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#1ee78a" stopOpacity={0.45} />
                <stop offset="95%" stopColor="#1ee78a" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
            <XAxis dataKey="hand" stroke="rgba(255,255,255,0.38)" tickLine={false} axisLine={false} />
            <YAxis stroke="rgba(255,255,255,0.38)" tickLine={false} axisLine={false} width={54} />
            <Tooltip contentStyle={{ background: "#07110d", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 8, color: "#fff" }} />
            <Area type="monotone" dataKey="balance" stroke="#1ee78a" fill="url(#bankroll)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
