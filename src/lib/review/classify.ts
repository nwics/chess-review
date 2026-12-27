import { Chess, type Square } from "chess.js";
import { winPercent } from "./score";
import { PIECE_VALUE } from "./timeline";
import type { Classification, FrameMove, PositionEval, Score } from "./types";

/** Win-probability loss (in points) from which a move gets each label. */
export const THRESHOLDS = { excellent: 2, inaccuracy: 5, mistake: 10, blunder: 15 } as const;
/** How much better than the runner-up a move must be to count as the only good one. */
const ONLY_MOVE_GAP = 10;

/** Net material the side to move wins by capturing on `square` (static exchange). */
function exchangeGain(fen: string, square: Square): number {
  const chess = new Chess(fen);
  const target = chess.get(square);
  if (!target) return 0;
  const attackers = chess
    .moves({ verbose: true })
    .filter((m) => m.to === square && m.captured)
    .sort((a, b) => PIECE_VALUE[a.piece] - PIECE_VALUE[b.piece]);
  if (!attackers.length) return 0;
  return Math.max(0, PIECE_VALUE[target.type] - exchangeGain(attackers[0].after, square));
}

/** True when the moved piece can be taken for more than it just captured. */
export function isSacrifice(fenAfter: string, move: FrameMove): boolean {
  const won = move.captured ? PIECE_VALUE[move.captured] : 0;
  return exchangeGain(fenAfter, move.to) > won;
}

interface Input {
  move: FrameMove;
  fenAfter: string;
  before: PositionEval;
  scoreBefore: Score;
  scoreAfter: Score;
  isBook: boolean;
  previous?: { move: FrameMove; classification: Classification };
}

export function moveLoss(move: FrameMove, before: Score, after: Score): number {
  const drop = winPercent(before) - winPercent(after);
  return Math.max(0, move.color === "w" ? drop : -drop);
}

export function classifyMove(input: Input): Classification {
  const { move, before, scoreBefore, scoreAfter, previous } = input;
  if (input.isBook) return "book";

  const sign = move.color === "w" ? 1 : -1;
  const forMover = (s: Score) => (sign === 1 ? winPercent(s) : 100 - winPercent(s));

  if (before.lines[0]?.pv[0] === move.uci) {
    const runnerUp = before.lines[1];
    if (!runnerUp) return "best"; // forced
    const sacrifice = isSacrifice(input.fenAfter, move);
    const gap = forMover(before.lines[0].score) - forMover(runnerUp.score);
    if (gap >= THRESHOLDS.inaccuracy && forMover(scoreAfter) >= 50 && sacrifice) {
      return "brilliant";
    }
    // Getting out of check or simply taking material is not hard to find.
    const obvious = previous?.move.check || (move.captured && !sacrifice);
    if (gap >= ONLY_MOVE_GAP && !obvious) return "great";
    return "best";
  }

  // Walking into a forced mate is always an error, even when already losing:
  // win probability alone hardly moves there. Same cut-offs as Lichess.
  if (scoreAfter.kind === "mate" && scoreAfter.value * sign < 0 && scoreBefore.kind === "cp") {
    const cp = scoreBefore.value * sign;
    return cp < -999 ? "inaccuracy" : cp < -700 ? "mistake" : "blunder";
  }

  const loss = moveLoss(move, scoreBefore, scoreAfter);
  if (loss >= THRESHOLDS.mistake) {
    // The opponent just slipped and the chance was let go without becoming worse.
    const slipped = previous && ["mistake", "miss", "blunder"].includes(previous.classification);
    if (slipped && forMover(scoreAfter) >= 45) return "miss";
    return loss >= THRESHOLDS.blunder ? "blunder" : "mistake";
  }
  if (loss >= THRESHOLDS.inaccuracy) return "inaccuracy";
  return loss >= THRESHOLDS.excellent ? "good" : "excellent";
}
