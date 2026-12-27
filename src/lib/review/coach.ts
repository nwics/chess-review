import type { Classification } from "./types";

export const LABELS: Record<Classification, string> = {
  brilliant: "Brilliant",
  great: "Great",
  best: "Best",
  excellent: "Excellent",
  good: "Good",
  book: "Book",
  inaccuracy: "Inaccuracy",
  mistake: "Mistake",
  miss: "Miss",
  blunder: "Blunder",
};

const PHRASE: Record<Classification, string> = {
  brilliant: "is brilliant!",
  great: "is a great move!",
  best: "is the best move",
  excellent: "is excellent",
  good: "is a good move",
  book: "is a book move",
  inaccuracy: "is an inaccuracy",
  mistake: "is a mistake",
  miss: "is a miss",
  blunder: "is a blunder",
};

export const headline = (san: string, c: Classification) => `${san} ${PHRASE[c]}`;

/** Fallback comment for moves without a hand-written note. */
export function defaultComment(c: Classification, bestSan: string, opening: string): string {
  switch (c) {
    case "book":
      return `This is known theory in the ${opening}. Both sides are still following well-trodden paths.`;
    case "brilliant":
      return "A sacrifice that works, and nothing else comes close. The compensation is worth far more than the material.";
    case "great":
      return "This was the only move that keeps the position under control. Every alternative is clearly worse.";
    case "best":
      return "This is the engine's first choice here. There was nothing stronger in the position.";
    case "excellent":
      return `Practically as strong as the engine's first choice, ${bestSan}. Nothing was given away.`;
    case "good":
      return `A solid move. ${bestSan} was slightly more precise, but the evaluation barely changes.`;
    case "miss":
      return `Your opponent slipped and you had a chance to punish it. ${bestSan} was the way to do it.`;
    default:
      return `This gives away part of your position. ${bestSan} was the stronger choice.`;
  }
}

export const isImprovable = (c: Classification) => !["brilliant", "great", "best", "book"].includes(c);
