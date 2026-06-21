import { rankValue } from "./cards";
import { evaluateHand } from "./hand";
import type { Card, CountSnapshot, GameRules, StrategyMove, StrategyRecommendation } from "./types";

interface StrategyInput {
  playerCards: Card[];
  dealerUpcard?: Card;
  rules: GameRules;
  countSnapshot?: CountSnapshot;
  canDouble?: boolean;
  canSplit?: boolean;
  afterSplit?: boolean;
}

const MOVE_LABELS: Record<StrategyMove, string> = {
  hit: "Hit",
  stand: "Stand",
  double: "Double",
  split: "Split",
  surrender: "Surrender",
  insurance: "Insurance"
};

export function recommendMove(input: StrategyInput): StrategyRecommendation {
  const evaluation = evaluateHand(input.playerCards);
  const rules = input.rules;
  const allowedMoves = buildAllowedMoves(input);
  const dealerUpcard = input.dealerUpcard;

  if (!dealerUpcard) {
    return createRecommendation("hit", "hit", "low", allowedMoves, evaluation.label, "Enter a dealer upcard to calculate the full basic-strategy decision.", rules, "Waiting for dealer upcard.");
  }

  const dealerValue = dealerStrategyValue(dealerUpcard);

  if (evaluation.isBust) {
    return createRecommendation("stand", "stand", "high", ["stand"], evaluation.label, "The hand is already over 21, so no further playing decision can improve it.", rules, "Bust hand.");
  }

  if (evaluation.isBlackjack) {
    return createRecommendation("stand", "stand", "high", ["stand"], evaluation.label, "A natural blackjack is already the strongest completed player hand.", rules, "Natural blackjack.");
  }

  const baseMove = getBasicStrategyMove({
    total: evaluation.total,
    isSoft: evaluation.isSoft,
    isPair: evaluation.isPair,
    pairValue: evaluation.pairValue,
    dealerValue,
    rules,
    canDouble: input.canDouble ?? true,
    canSplit: input.canSplit ?? true,
    afterSplit: input.afterSplit ?? false
  });

  const countAdjustment = getCountAdjustment(baseMove, evaluation.total, evaluation.isSoft, dealerValue, rules, input.countSnapshot);
  const finalMove = countAdjustment?.move ?? baseMove;
  const why = buildWhy(finalMove, baseMove, evaluation.label, dealerValue, rules, countAdjustment?.note);
  const title = MOVE_LABELS[finalMove].toUpperCase();

  return {
    move: finalMove,
    baseMove,
    confidence: confidenceForMove(finalMove, baseMove, countAdjustment?.note),
    allowedMoves,
    title,
    why,
    ruleContext: ruleContext(rules),
    countNote: countAdjustment?.note ?? countNote(input.countSnapshot, dealerUpcard),
    handLabel: evaluation.label,
    tags: [
      evaluation.handType,
      dealerValue === 11 ? "dealer ace" : `dealer ${dealerValue}`,
      finalMove === baseMove ? "basic strategy" : "count adjusted"
    ]
  };
}

function buildAllowedMoves(input: StrategyInput): StrategyMove[] {
  const moves: StrategyMove[] = ["hit", "stand"];
  if (input.canDouble ?? true) moves.push("double");
  if ((input.canSplit ?? true) && evaluateHand(input.playerCards).isPair) moves.push("split");
  if (input.rules.surrenderAllowed !== "none") moves.push("surrender");
  if (input.dealerUpcard?.rank === "A" && input.countSnapshot && input.rules.countingMode !== "off") moves.push("insurance");
  return moves;
}

function dealerStrategyValue(card: Card): number {
  return card.rank === "A" ? 11 : rankValue(card.rank);
}

function getBasicStrategyMove(input: {
  total: number;
  isSoft: boolean;
  isPair: boolean;
  pairValue?: number;
  dealerValue: number;
  rules: GameRules;
  canDouble: boolean;
  canSplit: boolean;
  afterSplit: boolean;
}): StrategyMove {
  if (input.isPair && input.canSplit && input.pairValue) {
    const pairMove = pairStrategy(input.pairValue, input.dealerValue, input.rules);
    if (pairMove) return pairMove;
  }

  const surrender = surrenderStrategy(input.total, input.isSoft, input.dealerValue, input.rules);
  if (surrender) return surrender;

  if (input.isSoft) return softStrategy(input.total, input.dealerValue, input.canDouble);
  return hardStrategy(input.total, input.dealerValue, input.canDouble, input.rules);
}

function pairStrategy(pairValue: number, dealer: number, rules: GameRules): StrategyMove | undefined {
  if (pairValue === 11 || pairValue === 8) return "split";
  if (pairValue === 10) return "stand";
  if (pairValue === 9) return [2, 3, 4, 5, 6, 8, 9].includes(dealer) ? "split" : "stand";
  if (pairValue === 7) return dealer >= 2 && dealer <= 7 ? "split" : "hit";
  if (pairValue === 6) return dealer >= 2 && dealer <= 6 ? "split" : "hit";
  if (pairValue === 5) return dealer >= 2 && dealer <= 9 ? "double" : "hit";
  if (pairValue === 4) return rules.doubleAfterSplit && (dealer === 5 || dealer === 6) ? "split" : "hit";
  if (pairValue === 3 || pairValue === 2) {
    if (rules.doubleAfterSplit) return dealer >= 2 && dealer <= 7 ? "split" : "hit";
    return dealer >= 4 && dealer <= 7 ? "split" : "hit";
  }
  return undefined;
}

function surrenderStrategy(total: number, isSoft: boolean, dealer: number, rules: GameRules): StrategyMove | undefined {
  if (rules.surrenderAllowed === "none" || isSoft) return undefined;
  if (total === 16 && [9, 10, 11].includes(dealer)) return "surrender";
  if (total === 15 && dealer === 10) return "surrender";
  if (rules.dealerHitsSoft17 && total === 17 && dealer === 11) return "surrender";
  return undefined;
}

function softStrategy(total: number, dealer: number, canDouble: boolean): StrategyMove {
  if (total >= 20) return "stand";
  if (total === 19) return dealer === 6 && canDouble ? "double" : "stand";
  if (total === 18) {
    if ([3, 4, 5, 6].includes(dealer) && canDouble) return "double";
    if ([2, 7, 8].includes(dealer)) return "stand";
    return "hit";
  }
  if (total === 17) return [3, 4, 5, 6].includes(dealer) && canDouble ? "double" : "hit";
  if (total === 16 || total === 15) return [4, 5, 6].includes(dealer) && canDouble ? "double" : "hit";
  if (total === 14 || total === 13) return [5, 6].includes(dealer) && canDouble ? "double" : "hit";
  return "hit";
}

function hardStrategy(total: number, dealer: number, canDouble: boolean, rules: GameRules): StrategyMove {
  if (total >= 17) return "stand";
  if (total >= 13 && total <= 16) return dealer >= 2 && dealer <= 6 ? "stand" : "hit";
  if (total === 12) return dealer >= 4 && dealer <= 6 ? "stand" : "hit";
  if (total === 11) {
    if (dealer === 11 && !rules.dealerHitsSoft17) return canDouble ? "double" : "hit";
    return canDouble ? "double" : "hit";
  }
  if (total === 10) return dealer >= 2 && dealer <= 9 && canDouble ? "double" : "hit";
  if (total === 9) return dealer >= 3 && dealer <= 6 && canDouble ? "double" : "hit";
  return "hit";
}

function getCountAdjustment(
  baseMove: StrategyMove,
  total: number,
  isSoft: boolean,
  dealer: number,
  rules: GameRules,
  count?: CountSnapshot
): { move: StrategyMove; note: string } | undefined {
  if (!count || rules.countingMode === "off" || isSoft) return undefined;
  const trueCount = count.trueCount;

  if (dealer === 11 && trueCount >= 3) {
    return {
      move: baseMove,
      note: `Hi-Lo true count is ${trueCount}. Insurance becomes mathematically defensible around +3, but it is tracked as a side-bet note rather than a main-hand shortcut.`
    };
  }

  if (total === 16 && dealer === 10 && trueCount >= 0 && baseMove === "hit") {
    return {
      move: "stand",
      note: `Count-aware deviation: hard 16 vs dealer 10 can stand at true count ${trueCount} or higher. Basic strategy without count is hit or surrender when available.`
    };
  }

  if (total === 15 && dealer === 10 && trueCount >= 4 && baseMove === "hit") {
    return {
      move: "stand",
      note: `Count-aware deviation: hard 15 vs dealer 10 can stand around true count +4. This is an advisory adjustment, not outcome prediction.`
    };
  }

  if (total === 10 && dealer === 10 && trueCount >= 4 && baseMove === "hit") {
    return {
      move: "double",
      note: `Count-aware deviation: hard 10 vs 10 can become a double at high true counts. Variance remains high.`
    };
  }

  return undefined;
}

function createRecommendation(
  move: StrategyMove,
  baseMove: StrategyMove,
  confidence: StrategyRecommendation["confidence"],
  allowedMoves: StrategyMove[],
  handLabel: string,
  why: string,
  rules: GameRules,
  title = MOVE_LABELS[move].toUpperCase()
): StrategyRecommendation {
  return {
    move,
    baseMove,
    confidence,
    allowedMoves,
    title,
    why,
    ruleContext: ruleContext(rules),
    handLabel,
    tags: ["incomplete"]
  };
}

function buildWhy(move: StrategyMove, baseMove: StrategyMove, handLabel: string, dealerValue: number, rules: GameRules, countAdjustment?: string): string {
  const dealerLabel = dealerValue === 11 ? "ace" : String(dealerValue);
  const baseText = `${handLabel} against dealer ${dealerLabel}: ${MOVE_LABELS[baseMove].toLowerCase()} is the basic-strategy play for these rules.`;
  if (countAdjustment && move !== baseMove) {
    return `${baseText} The displayed move reflects the count-aware advisory deviation.`;
  }
  if (move === "double") return `${baseText} Doubling increases exposure when the dealer pressure and player total make the extra card favorable over many hands.`;
  if (move === "split") return `${baseText} Splitting creates stronger independent hands instead of playing the pair as one weak total.`;
  if (move === "surrender") return `${baseText} Late surrender gives up half the bet to avoid a strongly negative full-hand spot.`;
  if (move === "stand") return `${baseText} Standing avoids taking unnecessary bust risk when the dealer is under more pressure or your total is already strong.`;
  return `${baseText} Hitting improves the hand more often than standing in this spot, despite short-term variance.`;
}

function ruleContext(rules: GameRules): string {
  return `${rules.deckCount} decks, dealer ${rules.dealerHitsSoft17 ? "hits" : "stands"} soft 17, ${rules.surrenderAllowed} surrender, double after split ${rules.doubleAfterSplit ? "on" : "off"}, blackjack pays ${rules.blackjackPayout}.`;
}

function countNote(count?: CountSnapshot, dealerUpcard?: Card): string | undefined {
  if (!count) return "Counting is off or no visible-card history is available. Recommendation is pure basic strategy.";
  const insurance = dealerUpcard?.rank === "A" && count.trueCount >= 3 ? " Insurance is count-justified as a side-bet note." : "";
  return `Running count ${count.runningCount}, true count ${count.trueCount} with about ${count.decksRemaining.toFixed(1)} decks left.${insurance}`;
}

function confidenceForMove(move: StrategyMove, baseMove: StrategyMove, note?: string): StrategyRecommendation["confidence"] {
  if (move !== baseMove || note) return "medium";
  if (move === "surrender" || move === "double" || move === "split") return "high";
  return "high";
}
