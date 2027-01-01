import { Chess, type Color, type Move, type PieceSymbol, type Square } from "chess.js";
import type { BoardPiece, Frame, FrameMove } from "./types";

export function startFrame(chess: Chess): Frame {
  const pieces: BoardPiece[] = chess
    .board()
    .flat()
    .filter((p) => p !== null)
    .map((p) => ({ id: `${p.color}${p.type}-${p.square}`, type: p.type, color: p.color, square: p.square }));
  return { fen: chess.fen(), pieces };
}

function toFrameMove(m: Move): FrameMove {
  return {
    uci: m.lan,
    san: m.san,
    from: m.from,
    to: m.to,
    color: m.color,
    captured: m.captured,
    castle: m.isKingsideCastle() || m.isQueensideCastle(),
    check: /[+#]$/.test(m.san),
  };
}

function movePieces(pieces: BoardPiece[], m: Move): BoardPiece[] {
  const rank = m.from[1];
  const capturedOn = m.isEnPassant() ? `${m.to[0]}${rank}` : m.captured ? m.to : null;
  const rook = m.isKingsideCastle() ? ["h", "f"] : m.isQueensideCastle() ? ["a", "d"] : null;
  return pieces
    .filter((p) => p.square !== capturedOn)
    .map((p) => {
      if (p.square === m.from) return { ...p, square: m.to, type: m.promotion ?? p.type };
      if (rook && p.square === `${rook[0]}${rank}`) return { ...p, square: `${rook[1]}${rank}` as Square };
      return p;
    });
}

/** Plays a UCI move on a frame. Returns null when the move is illegal. */
export function playUci(frame: Frame, uci: string): Frame | null {
  const chess = new Chess(frame.fen);
  try {
    const m = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    return { fen: chess.fen(), pieces: movePieces(frame.pieces, m), move: toFrameMove(m) };
  } catch {
    return null;
  }
}

export function sanToUci(fen: string, san: string): string {
  return new Chess(fen).move(san).lan;
}

export function playLine(from: Frame, line: string[]): Frame[] {
  const frames: Frame[] = [];
  let current = from;
  for (const uci of line) {
    const next = playUci(current, uci);
    if (!next) break;
    frames.push(next);
    current = next;
  }
  return frames;
}

const START_COUNT: Record<PieceSymbol, number> = { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 };
export const PIECE_VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Pieces `color` has captured, and its material lead (never negative). */
export function capturedBy(frame: Frame, color: Color) {
  const left = (c: Color, t: PieceSymbol) => frame.pieces.filter((p) => p.color === c && p.type === t).length;
  const enemy: Color = color === "w" ? "b" : "w";
  const pieces = (["p", "n", "b", "r", "q"] as const).flatMap((t) =>
    Array<PieceSymbol>(Math.max(0, START_COUNT[t] - left(enemy, t))).fill(t),
  );
  const total = (c: Color) => frame.pieces.reduce((sum, p) => sum + (p.color === c ? PIECE_VALUE[p.type] : 0), 0);
  return { pieces, lead: Math.max(0, total(color) - total(enemy)) };
}
