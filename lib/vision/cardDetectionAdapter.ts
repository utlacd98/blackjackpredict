import type { Card } from "@/lib/blackjack/types";

export interface ImageFrame {
  id: string;
  source: "upload" | "simulated";
  width?: number;
  height?: number;
  dataUrl?: string;
  createdAt: string;
}

export interface DetectedCard {
  card: Card;
  confidence: number;
  context: "human-dealer" | "digital-table";
  bounds?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface CardDetectionResult {
  frameId: string;
  cards: DetectedCard[];
  warnings: string[];
}

export interface CardDetector {
  detect(frame: ImageFrame): Promise<CardDetectionResult>;
}

// Ethical boundary: this adapter is intentionally limited to user-owned practice
// footage, uploaded screenshots, demo feeds, and internal simulator frames. It is
// not a screen scraper, auto-clicker, or integration path for gambling sites.
export class MockCardDetector implements CardDetector {
  async detect(frame: ImageFrame): Promise<CardDetectionResult> {
    const demoCards: DetectedCard[] =
      frame.source === "upload"
        ? [
            { card: { rank: "10", suit: "C" }, confidence: 0.91, context: "digital-table", bounds: { x: 84, y: 116, width: 64, height: 92 } },
            { card: { rank: "A", suit: "D" }, confidence: 0.88, context: "digital-table", bounds: { x: 156, y: 116, width: 64, height: 92 } }
          ]
        : [
            { card: { rank: "8", suit: "H" }, confidence: 0.96, context: "human-dealer", bounds: { x: 120, y: 180, width: 72, height: 104 } },
            { card: { rank: "8", suit: "S" }, confidence: 0.94, context: "human-dealer", bounds: { x: 200, y: 182, width: 72, height: 104 } }
          ];

    return {
      frameId: frame.id,
      cards: demoCards,
      warnings: ["Mock detector only. Replace with a local model for owned/demo footage; do not connect to gambling platforms."]
    };
  }
}
