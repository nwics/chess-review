import type { Score } from "./types";

/** White's win probability (0-100), using Lichess' published logistic fit. */
export function winPercent(score: Score): number {
  if (score.kind === "over") return score.winner === "w" ? 100 : score.winner === "b" ? 0 : 50;
  if (score.kind === "mate") return score.value > 0 ? 100 : 0;
  return 100 / (1 + Math.exp(-0.00368208 * score.value));
}

/** Per-move accuracy (0-100) from the win probability lost (Lichess formula). */
export function moveAccuracy(loss: number): number {
  return Math.min(100, Math.max(0, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));
}

/** Blend of arithmetic and harmonic mean, so single blunders weigh more. */
export function gameAccuracy(accuracies: number[]): number {
  if (!accuracies.length) return 0;
  const n = accuracies.length;
  const mean = accuracies.reduce((a, b) => a + b, 0) / n;
  const harmonic = n / accuracies.reduce((a, b) => a + 1 / Math.max(b, 1), 0);
  return (mean + harmonic) / 2;
}

const RATING_CURVE = [
  [40, 200],
  [60, 700],
  [70, 1100],
  [80, 1600],
  [90, 2200],
  [96, 2700],
  [100, 3000],
] as const;

/** Heuristic only: interpolates a rating from game accuracy. */
export function estimateRating(accuracy: number): number {
  const curve = RATING_CURVE;
  if (accuracy <= curve[0][0]) return curve[0][1];
  for (let i = 1; i < curve.length; i++) {
    const [x1, y1] = curve[i];
    const [x0, y0] = curve[i - 1];
    if (accuracy <= x1) return Math.round((y0 + ((accuracy - x0) / (x1 - x0)) * (y1 - y0)) / 50) * 50;
  }
  return curve[curve.length - 1][1];
}

export function formatScore(score: Score): string {
  if (score.kind === "over") return score.winner === "w" ? "1-0" : score.winner === "b" ? "0-1" : "½";
  if (score.kind === "mate") return `${score.value < 0 ? "-" : ""}M${Math.abs(score.value)}`;
  const pawns = (score.value / 100).toFixed(1);
  if (Number(pawns) === 0) return "0.0";
  return score.value > 0 ? `+${pawns}` : pawns;
}
