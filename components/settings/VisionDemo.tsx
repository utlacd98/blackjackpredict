"use client";

import { useState } from "react";
import { HandDisplay } from "@/components/cards/HandDisplay";
import { MockCardDetector, type CardDetectionResult, type ImageFrame } from "@/lib/vision/cardDetectionAdapter";

const detector = new MockCardDetector();

export function VisionDemo() {
  const [result, setResult] = useState<CardDetectionResult>();
  const [mode, setMode] = useState<"human-dealer" | "digital-table">("human-dealer");

  async function runSimulated() {
    const frame: ImageFrame = {
      id: `sim-${Date.now()}`,
      source: "simulated",
      createdAt: new Date().toISOString()
    };
    const detected = await detector.detect(frame);
    setResult({
      ...detected,
      cards: detected.cards.map((card) => ({ ...card, context: mode }))
    });
  }

  async function upload(file?: File) {
    if (!file) return;
    const dataUrl = await fileToDataUrl(file);
    const frame: ImageFrame = {
      id: `upload-${Date.now()}`,
      source: "upload",
      dataUrl,
      createdAt: new Date().toISOString()
    };
    setResult(await detector.detect(frame));
  }

  return (
    <section className="glass-panel rounded-xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-white/50">Demo-only visual input adapter</p>
          <h2 className="mt-1 text-2xl font-semibold text-white">Visual card detection sandbox</h2>
        </div>
        <select
          value={mode}
          onChange={(event) => setMode(event.target.value as typeof mode)}
          className="rounded-lg border border-white/10 bg-black/35 px-3 py-2 text-sm text-white outline-none"
        >
          <option value="human-dealer">Human dealer style</option>
          <option value="digital-table">Digital table style</option>
        </select>
      </div>

      <p className="mt-4 max-w-3xl text-sm leading-6 text-white/50">
        This architecture is intentionally limited to uploaded screenshots, owned practice footage, demo feeds, and internal simulator frames. It does not scrape third-party gambling software or automate play.
      </p>

      <div className="mt-5 flex flex-wrap gap-3">
        <button className="rounded-lg bg-edge-green px-4 py-3 font-bold text-black shadow-glow" onClick={runSimulated}>
          Use simulated frame
        </button>
        <label className="cursor-pointer rounded-lg border border-edge-blue/35 bg-edge-blue/10 px-4 py-3 font-semibold text-edge-blue">
          Upload screenshot
          <input type="file" accept="image/*" className="hidden" onChange={(event) => void upload(event.target.files?.[0])} />
        </label>
      </div>

      {result ? (
        <div className="mt-5 rounded-xl border border-white/10 bg-black/20 p-4">
          <HandDisplay label="Mock detected cards" cards={result.cards.map((item) => item.card)} compact />
          <div className="mt-4 grid gap-2">
            {result.cards.map((item, index) => (
              <div key={index} className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm">
                <span className="font-semibold text-white">
                  {item.card.rank}
                  {item.card.suit ?? ""}
                </span>
                <span className="text-white/50">
                  {Math.round(item.confidence * 100)}% / {item.context}
                </span>
              </div>
            ))}
            {result.warnings.map((warning) => (
              <p key={warning} className="text-sm text-edge-gold">
                {warning}
              </p>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
