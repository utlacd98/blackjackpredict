"use client";

import { motion } from "framer-motion";
import { moveColor } from "@/lib/store";
import type { StrategyRecommendation } from "@/lib/blackjack/types";

export function RecommendationPanel({ recommendation }: { recommendation: StrategyRecommendation }) {
  return (
    <motion.section
      className="glass-panel rounded-xl p-5"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-white/40">Recommended move</p>
          <div className={`mt-3 inline-flex rounded-lg border px-5 py-3 text-3xl font-black tracking-normal ${moveColor(recommendation.move)}`}>
            {recommendation.title}
          </div>
        </div>
        <div className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-right">
          <p className="text-[0.68rem] uppercase tracking-[0.18em] text-white/35">Confidence</p>
          <p className="mt-1 text-sm font-semibold capitalize text-white">{recommendation.confidence}</p>
        </div>
      </div>

      <div className="mt-5 grid gap-3">
        <InfoBlock title="Why" body={recommendation.why} />
        <InfoBlock title="Rule context" body={recommendation.ruleContext} />
        <InfoBlock title="Count-aware note" body={recommendation.countNote ?? "No count-aware deviation is active for this spot."} />
      </div>
    </motion.section>
  );
}

function InfoBlock({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/20 p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-edge-green/100">{title}</p>
      <p className="mt-2 text-sm leading-6 text-white/70">{body}</p>
    </div>
  );
}
