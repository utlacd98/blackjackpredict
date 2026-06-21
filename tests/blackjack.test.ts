import { describe, expect, it } from "vitest";
import { parseCardInput } from "@/lib/blackjack/cards";
import { countCards, calculateTrueCount } from "@/lib/blackjack/counting";
import { evaluateHand } from "@/lib/blackjack/hand";
import { settleRound } from "@/lib/blackjack/simulator";
import { recommendMove } from "@/lib/blackjack/strategy";
import type { Card, RoundRecord } from "@/lib/blackjack/types";
import { aggregateMetrics, DEFAULT_SETTINGS } from "@/lib/storage";

const rules = DEFAULT_SETTINGS.rules;

function cards(input: string): Card[] {
  return parseCardInput(input).cards;
}

describe("card parser", () => {
  it("parses compact rank-only and suited input", () => {
    expect(cards("k4")).toEqual([{ rank: "K" }, { rank: "4" }]);
    expect(cards("ks4h")).toEqual([
      { rank: "K", suit: "S" },
      { rank: "4", suit: "H" }
    ]);
    expect(cards("10a")).toEqual([{ rank: "10" }, { rank: "A" }]);
    expect(cards("tcad")).toEqual([
      { rank: "10", suit: "C" },
      { rank: "A", suit: "D" }
    ]);
    expect(cards("8,8")).toEqual([{ rank: "8" }, { rank: "8" }]);
  });
});

describe("hand evaluation", () => {
  it("calculates hard, soft, pair, blackjack, and bust hands", () => {
    expect(evaluateHand(cards("k6")).label).toBe("Hard 16");
    expect(evaluateHand(cards("a7")).label).toBe("Soft 18");
    expect(evaluateHand(cards("88")).isPair).toBe(true);
    expect(evaluateHand(cards("a10")).isBlackjack).toBe(true);
    expect(evaluateHand(cards("k98")).isBust).toBe(true);
  });
});

describe("strategy", () => {
  it("recommends representative basic strategy moves", () => {
    expect(recommendMove({ playerCards: cards("88"), dealerUpcard: cards("10")[0], rules }).move).toBe("split");
    expect(recommendMove({ playerCards: cards("a7"), dealerUpcard: cards("9")[0], rules }).move).toBe("hit");
    expect(recommendMove({ playerCards: cards("10 6"), dealerUpcard: cards("10")[0], rules }).move).toBe("surrender");
    expect(recommendMove({ playerCards: cards("5 6"), dealerUpcard: cards("6")[0], rules }).move).toBe("double");
  });

  it("applies count-aware note without pretending to predict outcomes", () => {
    const rec = recommendMove({
      playerCards: cards("10 6"),
      dealerUpcard: cards("10")[0],
      rules: { ...rules, surrenderAllowed: "none", countingMode: "hi-lo-true" },
      countSnapshot: { runningCount: 2, trueCount: 1, decksRemaining: 2, seenCards: 104 }
    });
    expect(rec.move).toBe("stand");
    expect(rec.countNote).toContain("Count-aware");
  });
});

describe("counting", () => {
  it("calculates running and true count", () => {
    expect(countCards(cards("2 3 7 10 a"))).toBe(0);
    expect(calculateTrueCount(6, 2)).toBe(3);
  });
});

describe("settlement", () => {
  it("settles wins, losses, blackjack, and surrender", () => {
    expect(settleRound(cards("10 9"), cards("10 7"), 25, rules).net).toBe(25);
    expect(settleRound(cards("10 7"), cards("10 9"), 25, rules).net).toBe(-25);
    expect(settleRound(cards("a k"), cards("10 7"), 20, rules).net).toBe(30);
    expect(settleRound(cards("10 6"), cards("10 a"), 20, rules, { surrendered: true }).net).toBe(-10);
  });
});

describe("dashboard metrics", () => {
  it("aggregates representative round records", () => {
    const rounds: RoundRecord[] = [
      {
        id: "1",
        timestamp: "2026-01-01T00:00:00.000Z",
        mode: "trainer",
        playerCards: cards("10 6"),
        dealerUpcard: cards("10")[0],
        recommendedMove: "surrender",
        userMove: "stand",
        wasUserMoveCorrect: false,
        betAmount: 0,
        result: "loss",
        netCurrencyChange: 0,
        ruleSnapshot: rules
      },
      {
        id: "2",
        timestamp: "2026-01-01T00:01:00.000Z",
        mode: "practice-table",
        playerCards: cards("a k"),
        dealerUpcard: cards("9")[0],
        recommendedMove: "stand",
        userMove: "stand",
        wasUserMoveCorrect: true,
        betAmount: 20,
        result: "blackjack",
        netCurrencyChange: 30,
        ruleSnapshot: rules
      }
    ];
    const metrics = aggregateMetrics(rounds, DEFAULT_SETTINGS);
    expect(metrics.totalHands).toBe(2);
    expect(metrics.blackjacks).toBe(1);
    expect(metrics.netProfit).toBe(30);
    expect(metrics.accuracy).toBe(0.5);
    expect(metrics.mostCommonMistake).toContain("hard 16");
  });
});
