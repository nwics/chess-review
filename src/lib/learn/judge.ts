import { Chess, type Color } from "chess.js";
import type { Frame, Score } from "@/lib/review/types";
import type { LineExercise, PlayExercise } from "./types";

/** Advantage, in centipawns, that separates won endings from drawn ones. */
const WINNING = 250;

export type Ending = "win" | "loss" | "draw" | null;

/** How the game on the board has ended for `side`, if it has. */
export function endingFor(fen: string, side: Color): Ending {
  const chess = new Chess(fen);
  if (chess.isCheckmate()) return chess.turn() === side ? "loss" : "win";
  return chess.isStalemate() || chess.isInsufficientMaterial() || chess.isDrawByFiftyMoves() ? "draw" : null;
}

/** Whether `side` can still reach the goal with this evaluation. */
export function keepsGoal(score: Score, side: Color, goal: PlayExercise["goal"]): boolean {
  if (score.kind === "over") return goal === "draw" ? score.winner === null : score.winner === side;
  const value = score.value * (side === "w" ? 1 : -1);
  if (goal === "draw") return score.kind === "mate" ? value > 0 : value > -WINNING;
  return score.kind === "mate" ? value > 0 : value >= WINNING;
}

/** Checks a move in a fixed line. `ends` means nothing is left to play after it. */
export function checkLineMove(exercise: LineExercise, index: number, frame: Frame): { correct: boolean; ends: boolean } {
  const san = frame.move!.san;
  const last = index === exercise.moves.length - 1;
  if (san.endsWith("#")) return { correct: true, ends: true };
  const correct = san === exercise.moves[index] || (last && !!exercise.also?.includes(san));
  return { correct, ends: correct && last };
}
