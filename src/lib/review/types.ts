import type { Color, PieceSymbol, Square } from "chess.js";

/** All scores are from White's point of view. */
export type Score =
  | { kind: "cp"; value: number }
  /** Mate in |value|; positive when White mates. */
  | { kind: "mate"; value: number }
  /** The game has ended on the board. */
  | { kind: "over"; winner: Color | null };

export interface EngineLine {
  depth: number;
  score: Score;
  /** Principal variation in UCI notation. */
  pv: string[];
}

export interface PositionEval {
  /** MultiPV lines, best first. Empty when the game is over. */
  lines: EngineLine[];
  /** What the side that just moved would play if it could move again (UCI). */
  threat?: string;
}

/** The only thing the UI needs from an engine. */
export interface AnalysisEngine {
  name: string;
  /** How many positions may be evaluated at the same time. Default 1. */
  concurrency?: number;
  evaluate(fen: string, signal?: AbortSignal): Promise<PositionEval>;
}

export interface Player {
  name: string;
  rating?: number;
}

export interface GameRecord {
  white: Player;
  black: Player;
  event: string;
  result: string;
  opening: string;
  /** Number of leading plies that are opening theory. */
  bookPlies: number;
  pgn: string;
  /** Hand-written coach comments by ply; other moves get a generated one. */
  notes?: Record<number, string>;
  /** Coach message shown before the first move; generated when absent. */
  intro?: { title: string; body: string };
}

export const CLASSIFICATIONS = [
  "brilliant",
  "great",
  "best",
  "excellent",
  "good",
  "book",
  "inaccuracy",
  "mistake",
  "miss",
  "blunder",
] as const;
export type Classification = (typeof CLASSIFICATIONS)[number];

export interface BoardPiece {
  /** Stable across frames so that pieces can be animated. */
  id: string;
  type: PieceSymbol;
  color: Color;
  square: Square;
}

export interface Frame {
  fen: string;
  pieces: BoardPiece[];
  /** Move that led here; absent on the starting frame. */
  move?: FrameMove;
}

export interface FrameMove {
  uci: string;
  san: string;
  from: Square;
  to: Square;
  color: Color;
  captured?: PieceSymbol;
  castle: boolean;
  check: boolean;
}

export interface MoveReview {
  ply: number;
  move: FrameMove;
  classification: Classification;
  /** Win probability given away by the mover, 0-100. */
  loss: number;
  accuracy: number;
  bestUci: string;
  bestSan: string;
  /** Position evaluation after the move. */
  score: Score;
  headline: string;
  comment: string;
}

export interface SideSummary {
  accuracy: number;
  /** Rough estimate derived from accuracy only. */
  rating: number;
  counts: Record<Classification, number>;
}

export interface GameReview {
  game: GameRecord;
  /** frames[n] is the position after n plies. */
  frames: Frame[];
  evals: PositionEval[];
  /** scores[n] belongs to frames[n]. */
  scores: Score[];
  /** moves[n] leads from frames[n] to frames[n + 1]. */
  moves: MoveReview[];
  summary: Record<Color, SideSummary>;
}
