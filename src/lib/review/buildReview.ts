import { Chess, type Color } from "chess.js";
import { classifyMove, moveLoss } from "./classify";
import { defaultComment, headline } from "./coach";
import { estimateRating, gameAccuracy, moveAccuracy } from "./score";
import { playLine, playUci, startFrame } from "./timeline";
import {
  CLASSIFICATIONS,
  type AnalysisEngine,
  type Classification,
  type Frame,
  type GameRecord,
  type GameReview,
  type MoveReview,
  type PositionEval,
  type Score,
  type SideSummary,
} from "./types";

export function buildFrames(game: GameRecord): Frame[] {
  const chess = new Chess();
  chess.loadPgn(game.pgn);
  const ucis = chess.history({ verbose: true }).map((m) => m.lan);
  const start = startFrame(new Chess());
  return [start, ...playLine(start, ucis)];
}

export function scoreOf(fen: string, evaluation: PositionEval): Score {
  if (evaluation.lines[0]) return evaluation.lines[0].score;
  const chess = new Chess(fen);
  return { kind: "over", winner: chess.isCheckmate() ? (chess.turn() === "w" ? "b" : "w") : null };
}

function summarize(moves: MoveReview[], color: Color): SideSummary {
  const own = moves.filter((m) => m.move.color === color);
  const accuracy = gameAccuracy(own.map((m) => m.accuracy));
  const counts = Object.fromEntries(
    CLASSIFICATIONS.map((c) => [c, own.filter((m) => m.classification === c).length]),
  ) as Record<Classification, number>;
  return { accuracy, rating: estimateRating(accuracy), counts };
}

/** Pure step: raw engine output in, everything the UI renders out. */
export function buildReview(game: GameRecord, frames: Frame[], evals: PositionEval[]): GameReview {
  const scores = frames.map((f, i) => scoreOf(f.fen, evals[i]));
  const moves: MoveReview[] = [];
  for (let i = 1; i < frames.length; i++) {
    const move = frames[i].move!;
    const before = evals[i - 1];
    const bestUci = before.lines[0].pv[0];
    const bestSan = playUci(frames[i - 1], bestUci)?.move?.san ?? bestUci;
    const loss = move.uci === bestUci ? 0 : moveLoss(move, scores[i - 1], scores[i]);
    const classification = classifyMove({
      move,
      fenAfter: frames[i].fen,
      before,
      scoreBefore: scores[i - 1],
      scoreAfter: scores[i],
      isBook: i <= game.bookPlies,
      previous: moves[i - 2],
    });
    moves.push({
      ply: i,
      move,
      classification,
      loss,
      accuracy: classification === "book" ? 100 : moveAccuracy(loss),
      bestUci,
      bestSan,
      score: scores[i],
      headline: headline(move.san, classification),
      comment: game.notes?.[i] ?? defaultComment(classification, bestSan, game.opening),
    });
  }
  return { game, frames, evals, scores, moves, summary: { w: summarize(moves, "w"), b: summarize(moves, "b") } };
}

/** Skips the engine when there is no legal move left. */
export async function evaluatePosition(engine: AnalysisEngine, fen: string, signal?: AbortSignal): Promise<PositionEval> {
  if (!new Chess(fen).moves().length) return { lines: [] };
  const evaluation = await engine.evaluate(fen, signal);
  if (!evaluation.lines[0]?.pv[0]) throw new Error("The engine returned no move for a position");
  return evaluation;
}

export async function analyzeGame(
  game: GameRecord,
  frames: Frame[],
  engine: AnalysisEngine,
  options: { onProgress?: (done: number, total: number) => void; signal?: AbortSignal } = {},
): Promise<GameReview> {
  const evals = new Array<PositionEval>(frames.length);
  let next = 0;
  let done = 0;
  const work = async () => {
    while (next < frames.length) {
      options.signal?.throwIfAborted();
      const index = next++;
      evals[index] = await evaluatePosition(engine, frames[index].fen, options.signal);
      options.onProgress?.(++done, frames.length);
    }
  };
  await Promise.all(Array.from({ length: engine.concurrency ?? 1 }, work));
  options.signal?.throwIfAborted();
  return buildReview(game, frames, evals);
}
