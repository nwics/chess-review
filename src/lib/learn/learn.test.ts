import { Chess } from "chess.js";
import { describe, expect, it } from "vitest";
import { LESSONS, PHASES } from "@/data/lessons";
import { playUci, startFrame } from "@/lib/review/timeline";
import type { Score } from "@/lib/review/types";
import { checkLineMove, endingFor, keepsGoal } from "./judge";
import type { LineExercise } from "./types";

describe("lesson content", () => {
  it("has unique ids and covers every phase", () => {
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length);
    PHASES.forEach((p) => expect(LESSONS.some((l) => l.phase === p.id)).toBe(true));
  });
  it.each(LESSONS.flatMap((l) => l.exercises.map((x) => [`${l.id}: ${x.title}`, l, x] as const)))("%s is playable", (_name, lesson, x) => {
    const chess = new Chess(x.fen);
    if (x.kind === "play") {
      expect(chess.turn()).toBe(lesson.side);
      return;
    }
    x.moves.forEach((san, i) => {
      const mine = chess.turn() === lesson.side;
      if (x.guided && mine) expect(x.notes?.[i], `note for ${san}`).toBeTruthy();
      if (i === x.moves.length - 1) {
        expect(mine, "ends on the learner's move").toBe(true);
        x.also?.forEach((other) => expect(chess.moves()).toContain(other));
      }
      expect(chess.move(san).san).toBe(san);
    });
  });
});

describe("judging", () => {
  const cp = (value: number): Score => ({ kind: "cp", value });
  const mate = (value: number): Score => ({ kind: "mate", value });
  it("knows when a goal is still possible", () => {
    expect(keepsGoal(cp(600), "w", "promote")).toBe(true);
    expect(keepsGoal(cp(0), "w", "promote")).toBe(false);
    expect(keepsGoal(mate(-5), "b", "mate")).toBe(true);
    expect(keepsGoal(cp(40), "b", "draw")).toBe(true);
    expect(keepsGoal(cp(900), "b", "draw")).toBe(false);
    expect(keepsGoal(mate(5), "b", "draw")).toBe(false);
  });
  it("recognizes the end of a game", () => {
    expect(endingFor("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1", "w")).toBe("draw"); // stalemate
    expect(endingFor("7k/6Q1/6K1/8/8/8/8/8 b - - 0 1", "w")).toBe("win");
    expect(endingFor("7k/6Q1/6K1/8/8/8/8/8 b - - 0 1", "b")).toBe("loss");
    expect(endingFor("7k/8/6K1/8/8/8/8/8 b - - 0 1", "w")).toBe("draw");
    expect(endingFor(new Chess().fen(), "w")).toBeNull();
  });
  it("accepts listed alternatives on the last move only, and any mate", () => {
    const exercise = { kind: "line", moves: ["e4", "e5", "Nf3"], also: ["Nc3"] } as LineExercise;
    const play = (uci: string) => playUci(startFrame(new Chess("rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2")), uci)!;
    expect(checkLineMove(exercise, 2, play("g1f3"))).toEqual({ correct: true, ends: true });
    expect(checkLineMove(exercise, 2, play("b1c3"))).toEqual({ correct: true, ends: true });
    expect(checkLineMove(exercise, 0, play("b1c3")).correct).toBe(false);
    const back = playUci(startFrame(new Chess("6k1/5ppp/8/8/8/8/5PPP/3RR1K1 w - - 0 1")), "e1e8")!;
    expect(checkLineMove(exercise, 0, back)).toEqual({ correct: true, ends: true });
  });
});
