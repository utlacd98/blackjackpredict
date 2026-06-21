"use client";

import { useRef, useState } from "react";
import { useBlackjackStore } from "@/lib/store";
import type { BlackjackPayout, CountingMode, GameRules, SurrenderRule } from "@/lib/blackjack/types";

export function RulesForm() {
  const settings = useBlackjackStore((state) => state.settings);
  const setSettings = useBlackjackStore((state) => state.setSettings);
  const setRules = useBlackjackStore((state) => state.setRules);
  const exportBackup = useBlackjackStore((state) => state.exportBackup);
  const importBackup = useBlackjackStore((state) => state.importBackup);
  const resetData = useBlackjackStore((state) => state.resetData);
  const adjustBankroll = useBlackjackStore((state) => state.adjustBankroll);
  const resetBankroll = useBlackjackStore((state) => state.resetBankroll);
  const [bankrollDelta, setBankrollDelta] = useState(100);
  const [status, setStatus] = useState<string>();
  const fileRef = useRef<HTMLInputElement>(null);

  function downloadBackup() {
    const blob = new Blob([exportBackup()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `blackjack-edge-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function importFile(file?: File) {
    if (!file) return;
    const text = await file.text();
    importBackup(text);
    setStatus("Imported backup");
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_24rem]">
      <section className="glass-panel rounded-xl p-5">
        <div>
          <p className="text-sm text-white/50">Rules, trainer behavior, theme, and local data</p>
          <h2 className="mt-1 text-2xl font-semibold text-white">Settings</h2>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <Panel title="Blackjack rules">
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Number of decks"
                value={String(settings.rules.deckCount)}
                onChange={(value) => setRules({ deckCount: Number(value) as GameRules["deckCount"] })}
                options={["1", "2", "4", "6", "8"]}
              />
              <Select
                label="Surrender allowed"
                value={settings.rules.surrenderAllowed}
                onChange={(value) => setRules({ surrenderAllowed: value as SurrenderRule })}
                options={["none", "early", "late"]}
              />
              <Select
                label="Blackjack payout"
                value={settings.rules.blackjackPayout}
                onChange={(value) => setRules({ blackjackPayout: value as BlackjackPayout })}
                options={["3:2", "6:5"]}
              />
              <Select
                label="Counting mode"
                value={settings.rules.countingMode}
                onChange={(value) => setRules({ countingMode: value as CountingMode })}
                options={["off", "hi-lo-running", "hi-lo-true"]}
              />
              <NumberField label="Deck penetration" value={settings.rules.penetration} min={0.25} max={0.95} step={0.05} onChange={(value) => setRules({ penetration: value })} />
              <Toggle label="Dealer hits soft 17" value={settings.rules.dealerHitsSoft17} onChange={(value) => setRules({ dealerHitsSoft17: value })} />
              <Toggle label="Double after split" value={settings.rules.doubleAfterSplit} onChange={(value) => setRules({ doubleAfterSplit: value })} />
              <Toggle label="Resplit aces" value={settings.rules.resplitAces} onChange={(value) => setRules({ resplitAces: value })} />
            </div>
          </Panel>

          <Panel title="Trainer and display">
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Trainer difficulty"
                value={settings.trainerDifficulty}
                onChange={(value) => setSettings({ trainerDifficulty: value as typeof settings.trainerDifficulty })}
                options={["beginner", "intermediate", "advanced", "expert"]}
              />
              <Select
                label="Theme intensity"
                value={settings.themeIntensity}
                onChange={(value) => setSettings({ themeIntensity: value as typeof settings.themeIntensity })}
                options={["Minimal dark", "Neon table", "Pro cockpit"]}
              />
              <Select
                label="Recommendation display"
                value={settings.recommendationVisibility}
                onChange={(value) => setSettings({ recommendationVisibility: value as typeof settings.recommendationVisibility })}
                options={["always", "after-decision", "hidden"]}
              />
              <Toggle label="Sound effects" value={settings.soundEnabled} onChange={(value) => setSettings({ soundEnabled: value })} />
              <Toggle label="Animations" value={settings.animationsEnabled} onChange={(value) => setSettings({ animationsEnabled: value })} />
            </div>
          </Panel>

          <Panel title="Virtual currency">
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Currency name"
                value={settings.currencyName}
                onChange={(value) => setSettings({ currencyName: value as typeof settings.currencyName })}
                options={["Chips", "Credits", "Coins", "Custom"]}
              />
              <TextField label="Custom name" value={settings.customCurrencyName} onChange={(value) => setSettings({ customCurrencyName: value })} />
              <NumberField label="Starting bankroll" value={settings.startingBankroll} min={0} step={50} onChange={(value) => setSettings({ startingBankroll: value })} />
              <NumberField label="Default bet" value={settings.defaultBet} min={1} step={5} onChange={(value) => setSettings({ defaultBet: value })} />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <input
                type="number"
                value={bankrollDelta}
                onChange={(event) => setBankrollDelta(Number(event.target.value))}
                className="w-32 rounded-lg border border-white/10 bg-black/35 px-3 py-2 text-white outline-none focus:border-edge-green/50"
              />
              <button className="rounded-lg border border-edge-green/35 bg-edge-green/10 px-4 py-2 font-semibold text-edge-green" onClick={() => adjustBankroll(bankrollDelta, "Manual add")}>
                Add
              </button>
              <button className="rounded-lg border border-edge-red/35 bg-edge-red/10 px-4 py-2 font-semibold text-edge-red" onClick={() => adjustBankroll(-Math.abs(bankrollDelta), "Manual remove")}>
                Remove
              </button>
              <button className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 font-semibold text-white/70" onClick={() => resetBankroll()}>
                Reset bankroll
              </button>
            </div>
          </Panel>

          <Panel title="Data backup">
            <div className="flex flex-wrap gap-3">
              <button className="rounded-lg bg-edge-green px-4 py-3 font-bold text-black shadow-glow" onClick={downloadBackup}>
                Export JSON
              </button>
              <button className="rounded-lg border border-edge-blue/35 bg-edge-blue/10 px-4 py-3 font-semibold text-edge-blue" onClick={() => fileRef.current?.click()}>
                Import JSON
              </button>
              <button
                className="rounded-lg border border-edge-red/35 bg-edge-red/10 px-4 py-3 font-semibold text-edge-red"
                onClick={() => {
                  if (window.confirm("Reset all local Blackjack Edge Trainer data?")) resetData();
                }}
              >
                Reset all data
              </button>
            </div>
            <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={(event) => void importFile(event.target.files?.[0])} />
            {status ? <p className="mt-3 text-sm text-edge-green">{status}</p> : null}
          </Panel>
        </div>
      </section>

      <aside className="space-y-4">
        <div className="glass-panel rounded-xl p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-white/40">Current rules</p>
          <p className="mt-3 text-sm leading-6 text-white/55">
            {settings.rules.deckCount} decks, dealer {settings.rules.dealerHitsSoft17 ? "hits" : "stands"} soft 17, {settings.rules.surrenderAllowed} surrender, blackjack pays{" "}
            {settings.rules.blackjackPayout}.
          </p>
        </div>
        <div className="rounded-xl border border-edge-gold/25 bg-edge-gold/10 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-edge-gold">Practice currency only</p>
          <p className="mt-3 text-sm leading-6 text-white/55">
            Balances are local virtual counters for drills and simulation. There are no deposits, withdrawals, payments, or gambling-service integrations.
          </p>
        </div>
      </aside>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/20 p-4">
      <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-edge-green/100">{title}</h3>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[] }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs uppercase tracking-[0.16em] text-white/40">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="w-full rounded-lg border border-white/10 bg-black/35 px-3 py-3 text-white outline-none focus:border-edge-green/50">
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function TextField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs uppercase tracking-[0.16em] text-white/40">{label}</span>
      <input value={value} onChange={(event) => onChange(event.target.value)} className="w-full rounded-lg border border-white/10 bg-black/35 px-3 py-3 text-white outline-none focus:border-edge-green/50" />
    </label>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs uppercase tracking-[0.16em] text-white/40">{label}</span>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-full rounded-lg border border-white/10 bg-black/35 px-3 py-3 text-white outline-none focus:border-edge-green/50"
      />
    </label>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-3 text-left text-sm font-semibold ${
        value ? "border-edge-green/35 bg-edge-green/10 text-edge-green" : "border-white/10 bg-white/5 text-white/55"
      }`}
    >
      <span>{label}</span>
      <span className={`h-5 w-10 rounded-full p-0.5 transition ${value ? "bg-edge-green" : "bg-white/15"}`}>
        <span className={`block h-4 w-4 rounded-full bg-black transition ${value ? "translate-x-5" : "translate-x-0"}`} />
      </span>
    </button>
  );
}
