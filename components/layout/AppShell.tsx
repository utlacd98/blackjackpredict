"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  BookOpen,
  Bot,
  Gauge,
  Home,
  Landmark,
  Menu,
  Settings,
  Spade,
  Target,
  X
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useBlackjackStore, useDashboardMetrics } from "@/lib/store";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/predictor", label: "Live Predictor", icon: Gauge },
  { href: "/trainer", label: "Trainer Mode", icon: Target },
  { href: "/practice", label: "Practice Table", icon: Landmark },
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/strategy", label: "Strategy", icon: BookOpen },
  { href: "/settings", label: "Settings", icon: Settings }
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hydrate = useBlackjackStore((state) => state.hydrate);
  const settings = useBlackjackStore((state) => state.settings);
  const metrics = useDashboardMetrics();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const currency = settings.currencyName === "Custom" ? settings.customCurrencyName : settings.currencyName;
  const pageTitle = useMemo(() => NAV_ITEMS.find((item) => item.href === pathname)?.label ?? "Blackjack Edge Trainer", [pathname]);

  return (
    <div className="min-h-screen text-edge-ink">
      <div className="fixed inset-0 -z-10 felt-grid opacity-40" />
      <aside className="fixed left-0 top-0 z-40 hidden h-screen w-72 border-r border-white/10 bg-black/35 px-4 py-5 backdrop-blur-xl lg:block">
        <Brand />
        <nav className="mt-8 space-y-1">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.href} item={item} active={pathname === item.href} />
          ))}
        </nav>
        <div className="absolute bottom-5 left-4 right-4 rounded-lg border border-edge-green/20 bg-edge-green/10 p-4">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-edge-green">
            <Bot className="h-4 w-4" />
            Local practice only
          </div>
          <p className="mt-2 text-sm leading-5 text-white/55">
            Tracks strategy quality and simulation results. No real-money tools or third-party automation.
          </p>
        </div>
      </aside>

      <header className="sticky top-0 z-30 border-b border-white/10 bg-black/45 px-4 py-3 backdrop-blur-xl lg:ml-72 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <button
              aria-label="Open navigation"
              className="rounded-lg border border-white/10 bg-white/5 p-2 text-white lg:hidden"
              onClick={() => setOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm text-white/50">Blackjack Edge Trainer</p>
              <h1 className="truncate text-xl font-semibold tracking-normal text-white">{pageTitle}</h1>
            </div>
          </div>
          <div className="hidden items-center gap-3 md:flex">
            <TopMetric label="Bankroll" value={`${Math.round(settings.currentBankroll).toLocaleString()} ${currency}`} tone="green" />
            <TopMetric label="Accuracy" value={`${Math.round(metrics.accuracy * 100)}%`} tone="blue" />
            <TopMetric label="Hands" value={metrics.totalHands.toLocaleString()} tone="gold" />
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open ? (
          <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button className="absolute inset-0 bg-black/70" aria-label="Close navigation" onClick={() => setOpen(false)} />
            <motion.aside
              className="absolute left-0 top-0 h-full w-[min(86vw,20rem)] border-r border-white/10 bg-felt-950 p-4 shadow-2xl"
              initial={{ x: -340 }}
              animate={{ x: 0 }}
              exit={{ x: -340 }}
              transition={{ type: "spring", stiffness: 260, damping: 28 }}
            >
              <div className="flex items-center justify-between">
                <Brand />
                <button className="rounded-lg border border-white/10 bg-white/5 p-2" aria-label="Close navigation" onClick={() => setOpen(false)}>
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="mt-8 space-y-1">
                {NAV_ITEMS.map((item) => (
                  <NavLink key={item.href} item={item} active={pathname === item.href} />
                ))}
              </nav>
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <main className="px-4 py-6 lg:ml-72 lg:px-8">
        <motion.div
          key={pathname}
          initial={settings.animationsEnabled ? { opacity: 0, y: 10 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24 }}
          className="mx-auto max-w-7xl"
        >
          {children}
        </motion.div>
      </main>
    </div>
  );
}

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-3">
      <span className="grid h-11 w-11 place-items-center rounded-xl border border-edge-green/35 bg-edge-green/10 text-edge-green shadow-glow">
        <Spade className="h-5 w-5 fill-current" />
      </span>
      <span>
        <span className="block text-base font-semibold text-white">Blackjack Edge</span>
        <span className="block text-xs uppercase tracking-[0.2em] text-edge-green/100">Trainer</span>
      </span>
    </Link>
  );
}

function NavLink({ item, active }: { item: (typeof NAV_ITEMS)[number]; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${
        active ? "border border-edge-green/30 bg-edge-green/10 text-edge-green shadow-glow" : "text-white/55 hover:bg-white/5 hover:text-white"
      }`}
    >
      <Icon className="h-4 w-4" />
      <span>{item.label}</span>
    </Link>
  );
}

function TopMetric({ label, value, tone }: { label: string; value: string; tone: "green" | "blue" | "gold" }) {
  const toneClass = tone === "green" ? "text-edge-green" : tone === "blue" ? "text-edge-blue" : "text-edge-gold";
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.045] px-4 py-2">
      <div className="text-[0.68rem] uppercase tracking-[0.18em] text-white/40">{label}</div>
      <div className={`mt-1 text-sm font-semibold ${toneClass}`}>{value}</div>
    </div>
  );
}
