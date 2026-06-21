export type Rank = "A" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "J" | "Q" | "K";

export type Suit = "S" | "H" | "D" | "C";

export interface Card {
  rank: Rank;
  suit?: Suit;
}

export type Hand = Card[];

export type StrategyMove = "hit" | "stand" | "double" | "split" | "surrender" | "insurance";

export type RoundResult = "win" | "loss" | "push" | "blackjack" | "surrender" | "bust";

export type SurrenderRule = "none" | "early" | "late";

export type BlackjackPayout = "3:2" | "6:5";

export type CountingMode = "off" | "hi-lo-running" | "hi-lo-true";

export interface GameRules {
  deckCount: 1 | 2 | 4 | 6 | 8;
  dealerHitsSoft17: boolean;
  doubleAfterSplit: boolean;
  surrenderAllowed: SurrenderRule;
  resplitAces: boolean;
  blackjackPayout: BlackjackPayout;
  penetration: number;
  countingMode: CountingMode;
}

export interface CountSnapshot {
  runningCount: number;
  trueCount: number;
  decksRemaining: number;
  seenCards: number;
}

export interface HandEvaluation {
  cards: Card[];
  total: number;
  hardTotal: number;
  softTotal: number;
  isSoft: boolean;
  isPair: boolean;
  pairRank?: Rank;
  pairValue?: number;
  isBlackjack: boolean;
  isBust: boolean;
  handType: "hard" | "soft" | "pair" | "blackjack" | "bust";
  label: string;
}

export interface StrategyRecommendation {
  move: StrategyMove;
  baseMove: StrategyMove;
  confidence: "high" | "medium" | "low";
  allowedMoves: StrategyMove[];
  title: string;
  why: string;
  ruleContext: string;
  countNote?: string;
  handLabel: string;
  tags: string[];
}

export type TrainerDifficulty = "beginner" | "intermediate" | "advanced" | "expert";

export interface TrainerScenario {
  id: string;
  difficulty: TrainerDifficulty;
  playerCards: Card[];
  dealerUpcard: Card;
  recommendation: StrategyRecommendation;
  createdAt: string;
}

export interface BankrollEvent {
  id: string;
  timestamp: string;
  amount: number;
  balance: number;
  reason: string;
}

export interface RoundRecord {
  id: string;
  timestamp: string;
  mode: "live-predictor" | "trainer" | "practice-table";
  playerCards: Card[];
  dealerUpcard?: Card;
  dealerFinalHand?: Card[];
  recommendedMove: StrategyMove;
  userMove?: StrategyMove;
  wasUserMoveCorrect?: boolean;
  decisionTimeMs?: number;
  betAmount: number;
  result?: RoundResult;
  netCurrencyChange: number;
  ruleSnapshot: GameRules;
  countSnapshot?: CountSnapshot;
}

export interface SessionRecord {
  id: string;
  startedAt: string;
  endedAt?: string;
  mode: RoundRecord["mode"];
  roundIds: string[];
  netCurrencyChange: number;
}

export interface DashboardMetrics {
  totalHands: number;
  wins: number;
  losses: number;
  pushes: number;
  blackjacks: number;
  busts: number;
  winRate: number;
  netProfit: number;
  startingBankroll: number;
  currentBankroll: number;
  bestSession: number;
  worstSession: number;
  averageBet: number;
  largestWin: number;
  largestLoss: number;
  accuracy: number;
  averageDecisionTimeMs: number;
  fastestCorrectDecisionMs?: number;
  mostCommonMistake: string;
  mistakeRateByHandType: Record<HandEvaluation["handType"], number>;
  dealerPerformance: Array<{ dealer: string; hands: number; winRate: number; net: number }>;
  playerTotalPerformance: Array<{ total: string; hands: number; accuracy: number; net: number }>;
  bankrollSeries: Array<{ hand: number; balance: number; timestamp: string }>;
  accuracyTrend: Array<{ hand: number; accuracy: number }>;
  decisionSpeedTrend: Array<{ hand: number; ms: number }>;
  recentRounds: RoundRecord[];
  insights: string[];
}

export interface ParseResult {
  cards: Card[];
  errors: string[];
}

export interface AppSettings {
  rules: GameRules;
  trainerDifficulty: TrainerDifficulty;
  currencyName: "Chips" | "Credits" | "Coins" | "Custom";
  customCurrencyName: string;
  startingBankroll: number;
  currentBankroll: number;
  defaultBet: number;
  themeIntensity: "Minimal dark" | "Neon table" | "Pro cockpit";
  soundEnabled: boolean;
  animationsEnabled: boolean;
  recommendationVisibility: "always" | "after-decision" | "hidden";
}

export interface TrainerStats {
  attempts: number;
  correct: number;
  totalDecisionTimeMs: number;
  fastestCorrectMs?: number;
  dailyStreak: number;
  lastTrainingDate?: string;
  mistakes: Record<string, number>;
}
