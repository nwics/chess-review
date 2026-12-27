import { Chess } from "chess.js";
import { beforeAll, describe, expect, it } from "vitest";
import { operaGame, operaGameAnalysis } from "@/data/opera-game";
import { analyzeGame, buildFrames } from "./buildReview";
import { classifyMove } from "./classify";
import { createMockEngine } from "./mockEngine";
import { formatScore, moveAccuracy, winPercent } from "./score";
import { playUci, startFrame } from "./timeline";
import type { FrameMove, GameReview, PositionEval, Score } from "./types";

const cp = (value: number): Score => ({ kind: "cp", value });

describe("score", () => {
  it("formats scores", () => {
    expect([cp(140), cp(-280), cp(-3), { kind: "mate", value: -3 } as const].map(formatScore)).toEqual([
      "+1.4",
      "-2.8",
      "0.0",
      "-M3",
    ]);
  });
  it("maps to win probability and accuracy", () => {
    expect(winPercent(cp(0))).toBe(50);
    expect(winPercent({ kind: "mate", value: -1 })).toBe(0);
    expect(moveAccuracy(0)).toBeCloseTo(100, 1);
  });
});

describe("timeline", () => {
  const from = (fen: string) => startFrame(new Chess(fen));
  const placement = (f: { pieces: { square: string; color: string; type: string }[] }) =>
    f.pieces.map((p) => p.square + p.color + p.type).sort();
  it.each([
    ["castling", "r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1", "e1g1"],
    ["en passant", "4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1", "e5d6"],
    ["capture promotion", "3rk3/2P5/8/8/8/8/8/4K3 w - - 0 1", "c7d8q"],
  ])("tracks pieces through %s", (_n, fen, uci) => {
    const next = playUci(from(fen), uci)!;
    expect(placement(next)).toEqual(placement(from(next.fen)));
  });
  it("rejects illegal moves", () => expect(playUci(startFrame(new Chess()), "e2e5")).toBeNull());
});

describe("classification", () => {
  const move = { uci: "a2a3", from: "a2", to: "a3", color: "w" } as FrameMove;
  const before: PositionEval = { lines: [{ depth: 1, score: cp(400), pv: ["b2b3"] }] };
  const fenAfter = new Chess().fen();
  const run = (after: number, previous?: "blunder") =>
    classifyMove({
      move,
      fenAfter,
      before,
      scoreBefore: cp(400),
      scoreAfter: cp(after),
      isBook: false,
      previous: previous && { move, classification: previous },
    });
  it("labels a missed punishment as a miss, but not when it turns into a worse position", () => {
    expect(run(0, "blunder")).toBe("miss");
    expect(run(0)).toBe("blunder");
    expect(run(-400, "blunder")).toBe("blunder");
  });
});

describe("opera game", () => {
  let review: GameReview;
  beforeAll(async () => {
    review = await analyzeGame(operaGame, buildFrames(operaGame), createMockEngine(operaGameAnalysis, 0));
  });
  it("covers the whole game and ends in mate", () => {
    expect(review.moves).toHaveLength(33);
    expect(formatScore(review.scores[33])).toBe("1-0");
  });
  it("finds the key moments", () => {
    const of = (c: string) => review.moves.filter((m) => m.classification === c).map((m) => m.move.san);
    expect(of("brilliant")).toEqual(["Nxb5", "Rxd7", "Qb8+"]);
    expect(of("blunder")).toEqual(["b5"]);
    for (const c of ["book", "best", "great", "inaccuracy", "mistake"]) expect(of(c).length, c).toBeGreaterThan(0);
  });
});
