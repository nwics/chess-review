import { Chess } from "chess.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { checkLineMove, endingFor, keepsGoal } from "@/lib/learn/judge";
import { markLearned } from "@/lib/learn/progress";
import type { Exercise, Lesson } from "@/lib/learn/types";
import { playUci, sanToUci, startFrame } from "@/lib/review/timeline";
import type { AnalysisEngine, Frame } from "@/lib/review/types";
import { useMoveSound } from "./useMoveSound";

export type LessonStatus =
  | "turn"
  /** A wrong move is on the board for a moment. */
  | "wrong"
  /** Waiting for the other side. */
  | "reply"
  /** The last move gave the goal away; it can be taken back. */
  | "slip"
  | "done"
  | "error";

const REPLY_MS = 550;
const WRONG_MS = 900;

const firstFrame = (exercise: Exercise) => startFrame(new Chess(exercise.fen));
const opponentStarts = (start: Frame, lesson: Lesson) => start.fen.split(" ")[1] !== lesson.side;

interface Engines {
  opponent: AnalysisEngine;
  hints: AnalysisEngine;
}

export function useLesson(lesson: Lesson, engines: Engines) {
  const [index, setIndex] = useState(0);
  const exercise = lesson.exercises[index];
  const [frames, setFrames] = useState<Frame[]>(() => [firstFrame(exercise)]);
  const [attempt, setAttempt] = useState<Frame | null>(null);
  const [status, setStatus] = useState<LessonStatus>(() => (opponentStarts(firstFrame(exercise), lesson) ? "reply" : "turn"));
  const [missed, setMissed] = useState<string | null>(null);
  /** 0: none, 1: which piece, 2: the whole move. */
  const [hintLevel, setHintLevel] = useState(0);
  const [hintUci, setHintUci] = useState<string | null>(null);
  const [thinking, setThinking] = useState(false);
  const [solved, setSolved] = useState<number[]>([]);
  const [sound, setSound] = useState(true);
  const playSound = useMoveSound(sound);

  // Everything asynchronous belongs to one turn and is dropped when it ends.
  const turn = useRef(new AbortController());
  const newTurn = useCallback(() => {
    turn.current.abort();
    turn.current = new AbortController();
    return turn.current.signal;
  }, []);

  const later = (signal: AbortSignal, ms: number, action: () => void) => {
    const timer = setTimeout(action, ms);
    signal.addEventListener("abort", () => clearTimeout(timer), { once: true });
  };

  const current = frames[frames.length - 1];
  const moveIndex = frames.length - 1;

  const clearHelp = () => {
    setMissed(null);
    setHintLevel(0);
    setHintUci(null);
    setThinking(false);
  };

  const load = useCallback(
    (next: number) => {
      const signal = newTurn();
      const target = lesson.exercises[next];
      const start = firstFrame(target);
      setIndex(next);
      setFrames([start]);
      setAttempt(null);
      clearHelp();
      const waits = opponentStarts(start, lesson);
      setStatus(waits ? "reply" : "turn");
      if (waits && target.kind === "line") {
        later(signal, REPLY_MS, () => {
          const reply = playUci(start, sanToUci(start.fen, target.moves[0]))!;
          setFrames([start, reply]);
          playSound(reply.move);
          setStatus("turn");
        });
      }
    },
    [lesson, newTurn, playSound],
  );

  // The first exercise may begin with the other side's move.
  const loaded = useRef<Lesson | null>(null);
  useEffect(() => {
    if (loaded.current === lesson) return;
    loaded.current = lesson;
    load(0);
  }, [lesson, load]);
  useEffect(
    () => () => {
      turn.current.abort();
      loaded.current = null;
    },
    [],
  );

  const finish = () => {
    setStatus("done");
    const all = solved.includes(index) ? solved : [...solved, index];
    setSolved(all);
    if (all.length === lesson.exercises.length) markLearned(lesson.id);
  };

  const askEngine = async (played: Frame[], signal: AbortSignal) => {
    if (exercise.kind !== "play") return;
    setStatus("reply");
    const frame = played[played.length - 1];
    try {
      const [evaluation] = await Promise.all([
        engines.opponent.evaluate(frame.fen, signal),
        new Promise((resolve) => setTimeout(resolve, REPLY_MS)),
      ]);
      if (signal.aborted) return;
      const best = evaluation.lines[0];
      if (!keepsGoal(best.score, lesson.side, exercise.goal)) return setStatus("slip");
      if (exercise.goal === "promote" && frame.move!.uci.length === 5) return finish();
      const reply = playUci(frame, best.pv[0])!;
      setFrames([...played, reply]);
      playSound(reply.move);
      const ending = endingFor(reply.fen, lesson.side);
      const own = Math.ceil(played.length / 2);
      const held = exercise.goal === "draw" && own >= (exercise.holdMoves ?? Infinity);
      if (ending === "loss" || (ending === "draw" && exercise.goal !== "draw")) setStatus("slip");
      else if (ending || held) finish();
      else setStatus("turn");
    } catch {
      if (!signal.aborted) setStatus("error");
    }
  };

  const onMove = (uci: string) => {
    if (status !== "turn") return;
    const next = playUci(current, uci);
    if (!next?.move) return;
    const signal = newTurn();
    playSound(next.move);

    if (exercise.kind === "play") {
      const played = [...frames, next];
      setFrames(played);
      clearHelp();
      const ending = endingFor(next.fen, lesson.side);
      if (ending) {
        if (ending === "win" || (ending === "draw" && exercise.goal === "draw")) finish();
        else setStatus("slip");
      } else void askEngine(played, signal);
      return;
    }

    const { correct, ends } = checkLineMove(exercise, moveIndex, next);
    if (!correct) {
      setAttempt(next);
      setMissed(next.move.san);
      setStatus("wrong");
      later(signal, WRONG_MS, () => {
        setAttempt(null);
        setStatus("turn");
      });
      return;
    }
    const played = [...frames, next];
    setFrames(played);
    clearHelp();
    if (ends) return finish();
    setStatus("reply");
    later(signal, REPLY_MS, () => {
      const reply = playUci(next, sanToUci(next.fen, exercise.moves[moveIndex + 1]))!;
      setFrames([...played, reply]);
      playSound(reply.move);
      if (moveIndex + 2 >= exercise.moves.length) finish();
      else setStatus("turn");
    });
  };

  const takeBack = () => {
    newTurn();
    // Go back to the learner's last turn, whoever moved last.
    let count = frames.length - 1;
    while (count > 1 && frames[count - 1].fen.split(" ")[1] !== lesson.side) count--;
    setFrames(frames.slice(0, count));
    clearHelp();
    setStatus("turn");
  };

  const askHint = async () => {
    if (hintUci) return setHintLevel(2);
    if (exercise.kind === "line") {
      setHintUci(sanToUci(current.fen, exercise.moves[moveIndex]));
      return setHintLevel(1);
    }
    const signal = newTurn();
    setThinking(true);
    try {
      const evaluation = await engines.hints.evaluate(current.fen, signal);
      if (signal.aborted) return;
      setHintUci(evaluation.lines[0].pv[0]);
      setHintLevel(1);
      setThinking(false);
    } catch {
      if (signal.aborted) return;
      setThinking(false);
      setStatus("error");
    }
  };

  const guide =
    exercise.kind === "line" && exercise.guided && status === "turn" && exercise.moves[moveIndex]
      ? sanToUci(current.fen, exercise.moves[moveIndex])
      : null;

  return {
    index, exercise, frames, frame: attempt ?? current, moveIndex, status, missed, hintLevel, hintUci, thinking, guide, solved, sound,
    onMove, takeBack, askHint, load,
    restart: () => load(index),
    toggleSound: () => setSound((s) => !s),
  };
}
