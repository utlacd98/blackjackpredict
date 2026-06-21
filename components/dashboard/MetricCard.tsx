export function MetricCard({ label, value, hint, tone = "green" }: { label: string; value: string; hint?: string; tone?: "green" | "blue" | "gold" | "red" }) {
  const color = tone === "green" ? "text-edge-green" : tone === "blue" ? "text-edge-blue" : tone === "gold" ? "text-edge-gold" : "text-edge-red";
  return (
    <div className="glass-panel rounded-xl p-4">
      <p className="text-xs uppercase tracking-[0.2em] text-white/40">{label}</p>
      <p className={`mt-3 text-3xl font-black ${color}`}>{value}</p>
      {hint ? <p className="mt-2 text-sm text-white/50">{hint}</p> : null}
    </div>
  );
}
