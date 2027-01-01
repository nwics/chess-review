import type { Color } from "chess.js";

export type Phase = "opening" | "middlegame" | "endgame";

interface ExerciseBase {
  title: string;
  /** Position to start from; the normal starting position when absent. */
  fen?: string;
  /** What the coach says before the first move. */
  prompt: string;
  /** What the coach says once it is solved. */
  done: string;
}

/** Follow a fixed line. The other side's moves are played automatically. */
export interface LineExercise extends ExerciseBase {
  kind: "line";
  moves: string[];
  /** Other good final moves. Any checkmate is accepted without listing it. */
  also?: string[];
  /** Explanations by index in `moves`. With `guided`, the move is shown as well. */
  notes?: Record<number, string>;
  guided?: boolean;
}

/** Play freely against the engine until the goal is reached. */
export interface PlayExercise extends ExerciseBase {
  kind: "play";
  fen: string;
  goal: "mate" | "promote" | "draw";
  /** For "draw": holding this many moves is enough. */
  holdMoves?: number;
}

export type Exercise = LineExercise | PlayExercise;

export interface Lesson {
  id: string;
  phase: Phase;
  title: string;
  summary: string;
  side: Color;
  ideas: string[];
  exercises: Exercise[];
}
