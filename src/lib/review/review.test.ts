import { Chess } from "chess.js";
import { beforeAll, describe, expect, it } from "vitest";
import { operaGame, operaGameAnalysis } from "@/data/opera-game";
import { analyzeGame, buildFrames } from "./buildReview";
import { classifyMove } from "./classify";
import { parsePgn, splitPgn } from "./parsePgn";
import { createRecordedEngine } from "./recordedEngine";
import { parseInfo, passTurn } from "./stockfishEngine";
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
    review = await analyzeGame(operaGame, buildFrames(operaGame), createRecordedEngine(operaGameAnalysis));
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

describe("PGN import", () => {
  const chessCom = `[Event "Live Chess"]\r
[Site "Chess.com"]\r
[Date "2026.12.01"]\r
[White "alice"]\r
[Black "bob"]\r
[Result "0-1"]\r
[WhiteElo "812"]\r
[BlackElo "845"]\r
[Termination "bob won by checkmate"]\r
\r
1. f3 {[%clk 0:09:58.1]} 1... e5 {[%clk 0:09:59]} 2. g4 $4 {[%clk 0:09:50]} (2. e4 Nf6) 2... Qh4# {[%clk 0:09:55]} 0-1\r
`;
  it("reads a Chess.com export with clocks, variations and ratings", () => {
    const game = parsePgn(chessCom);
    expect(game).toMatchObject({
      white: { name: "alice", rating: 812 },
      black: { name: "bob", rating: 845 },
      result: "0-1",
      event: "Live Chess, 2026.12.01",
    });
    expect(buildFrames(game)).toHaveLength(5);
  });
  it("accepts bare moves and names the opening", () => {
    const openings = { "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq": "King's Pawn Game" };
    expect(parsePgn("1.e4 e5 2.Ke2", openings)).toMatchObject({ opening: "King's Pawn Game", bookPlies: 2, result: "*" });
  });
  it("splits files with several games", () => {
    const games = splitPgn(`${chessCom}\r\n${chessCom}\n\n${chessCom}`);
    expect(games).toHaveLength(3);
    games.forEach((g) => expect(parsePgn(g).white.name).toBe("alice"));
    expect(splitPgn("  \n")).toEqual([]);
  });
  it.each([
    ["1. e4 e5 2. Ke3", /Ke3 is not legal/],
    ["hello there", /valid PGN|not legal/],
    ['[White "a"]', /No moves|valid PGN/],
    ['[SetUp "1"]\n[FEN "4k3/8/8/8/8/8/4P3/4K3 w - - 0 1"]\n\n1. e4', /standard starting position/],
  ])("explains what is wrong with %j", (pgn, message) => expect(() => parsePgn(pgn)).toThrow(message));
});

describe("UCI", () => {
  const info = "info depth 16 seldepth 20 multipv 2 score cp 35 nodes 9 nps 9 hashfull 0 time 5 pv e7e5 g1f3";
  it("turns scores to White's point of view", () => {
    expect(parseInfo(info, false)).toEqual({ rank: 2, line: { depth: 16, score: cp(-35), pv: ["e7e5", "g1f3"] } });
    expect(parseInfo(info.replace("cp 35", "mate -2"), true)?.line.score).toEqual({ kind: "mate", value: -2 });
  });
  it("skips bounds and other output", () => {
    expect(parseInfo(info.replace("cp 35", "cp 35 lowerbound"), true)).toBeNull();
    expect(parseInfo("info string hello", true)).toBeNull();
  });
  it("cannot pass the turn while in check", () => {
    expect(passTurn("4k3/8/8/8/8/8/4R3/4K3 b - - 0 1")).toBeNull();
    expect(passTurn(new Chess().fen())).toContain(" b KQkq - ");
  });
});
