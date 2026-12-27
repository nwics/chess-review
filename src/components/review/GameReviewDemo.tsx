"use client";

import { operaGame, operaGameAnalysis } from "@/data/opera-game";
import { createMockEngine } from "@/lib/review/mockEngine";
import { GameReview } from "./GameReview";

const engine = createMockEngine(operaGameAnalysis);

export function GameReviewDemo() {
  return <GameReview game={operaGame} engine={engine} />;
}
