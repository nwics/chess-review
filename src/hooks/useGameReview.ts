import type { Color } from "chess.js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { analyzeGame, buildFrames, evaluatePosition, scoreOf } from "@/lib/review/buildReview";
import { moveLoss, THRESHOLDS } from "@/lib/review/classify";
import { playLine, playUci } from "@/lib/review/timeline";
import type { AnalysisEngine, Classification, Frame, GameRecord, GameReview, Score } from "@/lib/review/types";
import { useMoveSound } from "./useMoveSound";

export type Mode =
  | { kind: "game" }
  /** Stepping through the engine line that starts instead of the played move. */
  | { kind: "line"; step: number }
  | { kind: "retry"; attempt: Frame | null; verdict: "best" | "good" | "wrong" | "checking" | null; hint: boolean };

export type Tab = "report" | "moves";
const GAME: Mode = { kind: "game" };
const FRESH_RETRY: Mode = { kind: "retry", attempt: null, verdict: null, hint: false };
const AUTOPLAY_MS = 1100;

interface Options {
  /** Side shown at the bottom of the board. */
  side?: Color;
  onReviewed?: (review: GameReview) => void;
}

export function useGameReview(game: GameRecord, engine: AnalysisEngine, { side = "w", onReviewed }: Options = {}) {
  const frames = useMemo(() => buildFrames(game), [game]);
  const [review, setReview] = useState<GameReview | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [run, setRun] = useState(0);

  const [ply, setPly] = useState(0);
  const [hoverPly, setHoverPly] = useState<number | null>(null);
  const [mode, setMode] = useState<Mode>(GAME);
  const [tab, setTab] = useState<Tab>("report");
  const [playing, setPlaying] = useState(false);
  const [flipped, setFlipped] = useState(side === "b");
  const [sound, setSound] = useState(true);
  const [arrows, setArrows] = useState(true);
  const [threats, setThreats] = useState(false);
  const playSound = useMoveSound(sound);
  const checking = useRef<AbortController | null>(null);
  useEffect(() => () => checking.current?.abort(), []);

  useEffect(() => {
    const abort = new AbortController();
    setReview(null);
    setProgress(0);
    setError(null);
    analyzeGame(game, frames, engine, {
      signal: abort.signal,
      onProgress: (done, total) => !abort.signal.aborted && setProgress(done / total),
    }).then(
      (result) => !abort.signal.aborted && setReview(result),
      (e) => !abort.signal.aborted && setError(e instanceof Error ? e.message : String(e)),
    );
    return () => abort.abort();
  }, [game, frames, engine, run]);

  useEffect(() => {
    if (review) onReviewed?.(review);
  }, [review, onReviewed]);

  const last = frames.length - 1;
  const moveReview = ply > 0 ? review?.moves[ply - 1] : undefined;

  const line = useMemo(() => {
    const pv = ply > 0 ? review?.evals[ply - 1].lines[0]?.pv : undefined;
    return pv ? playLine(frames[ply - 1], pv) : [];
  }, [review, frames, ply]);

  const goTo = useCallback(
    (target: number) => {
      const next = Math.min(last, Math.max(0, target));
      setMode(GAME);
      setHoverPly(null);
      if (next !== ply) playSound(frames[next].move);
      setPly(next);
    },
    [frames, last, ply, playSound],
  );

  const seek = useCallback(
    (target: number) => {
      setPlaying(false);
      goTo(target);
    },
    [goTo],
  );

  const showLine = useCallback(
    (step = 0) => {
      if (!line[step]) return;
      setPlaying(false);
      setHoverPly(null);
      setMode({ kind: "line", step });
      playSound(line[step].move);
    },
    [line, playSound],
  );

  const next = useCallback(() => {
    if (mode.kind === "line") showLine(Math.min(mode.step + 1, line.length - 1));
    else seek(ply + 1);
  }, [mode, line, ply, seek, showLine]);

  const prev = useCallback(() => {
    if (mode.kind === "line" && mode.step > 0) showLine(mode.step - 1);
    else if (mode.kind !== "game") setMode(GAME);
    else seek(ply - 1);
  }, [mode, ply, seek, showLine]);

  const togglePlay = useCallback(() => {
    setMode(GAME);
    if (!playing && ply === last) setPly(0);
    setPlaying(!playing);
  }, [playing, ply, last]);

  useEffect(() => {
    if (!playing) return;
    if (ply >= last) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => goTo(ply + 1), AUTOPLAY_MS);
    return () => clearTimeout(timer);
  }, [playing, ply, last, goTo]);

  const startRetry = useCallback(() => {
    setPlaying(false);
    setHoverPly(null);
    setMode(FRESH_RETRY);
  }, []);

  const attemptMove = useCallback(
    (uci: string) => {
      const attempt = playUci(frames[ply - 1], uci);
      if (!attempt?.move || !review) return;
      const { move, fen } = attempt;
      playSound(move);
      const isBest = uci === review.evals[ply - 1].lines[0].pv[0];
      const pending: Mode = { kind: "retry", attempt, verdict: isBest ? "best" : "checking", hint: false };
      setMode(pending);
      if (isBest) return;
      const settle = (verdict: "good" | "wrong") =>
        // Ignore the answer when the user has moved on in the meantime.
        setMode((current) => (current === pending ? { ...pending, verdict } : current));
      checking.current?.abort();
      checking.current = new AbortController();
      evaluatePosition(engine, fen, checking.current.signal).then(
        (after) => settle(moveLoss(move, review.scores[ply - 1], scoreOf(fen, after)) < THRESHOLDS.excellent ? "good" : "wrong"),
        () => settle("wrong"),
      );
    },
    [frames, ply, review, engine, playSound],
  );

  /** Jumps to the next move of that kind after the current one, wrapping around. */
  const jumpToClass = useCallback(
    (color: Color, classification: Classification) => {
      const hits = review?.moves.filter((m) => m.move.color === color && m.classification === classification) ?? [];
      const hit = hits.find((m) => m.ply > ply) ?? hits[0];
      if (hit) seek(hit.ply);
    },
    [review, ply, seek],
  );

  const exitMode = useCallback(() => setMode(GAME), []);
  const preview = useCallback(
    (target: number | null) => setHoverPly(mode.kind === "game" && !playing ? target : null),
    [mode, playing],
  );
  const flip = useCallback(() => setFlipped((f) => !f), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.querySelector("dialog[open]")) return;
      const el = e.target instanceof Element ? e.target : null;
      if (el?.closest("input, textarea, select, [contenteditable]")) return;
      // Space must keep activating a focused button.
      if (e.key === " " && el?.closest("button, a")) return;
      const actions: Record<string, () => void> = {
        ArrowLeft: prev,
        ArrowRight: next,
        Home: () => seek(0),
        End: () => seek(last),
        " ": togglePlay,
        f: flip,
        F: flip,
        Escape: exitMode,
      };
      const action = actions[e.key];
      if (!action) return;
      e.preventDefault();
      action();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next, seek, last, togglePlay, flip, exitMode]);

  const shownPly = mode.kind === "game" ? (hoverPly ?? ply) : ply;
  let frame = frames[shownPly];
  let score: Score = review?.scores[shownPly] ?? { kind: "cp", value: 0 };
  if (mode.kind === "line") {
    frame = line[mode.step] ?? frame;
    score = review?.scores[ply - 1] ?? score;
  } else if (mode.kind === "retry") {
    frame = mode.attempt ?? frames[ply - 1];
    score = review?.scores[ply - 1] ?? score;
  }

  return {
    game, frames, review, progress, error, retryAnalysis: () => setRun((r) => r + 1),
    ply, last, shownPly, hoverPly, mode, tab, frame, score, moveReview, line,
    playing, flipped, sound, arrows, threats,
    setTab, seek, next, prev, togglePlay, preview, showLine, startRetry, attemptMove, exitMode, jumpToClass, flip,
    showHint: () => setMode((m) => (m.kind === "retry" ? { ...m, hint: true } : m)),
    toggleSound: () => setSound((s) => !s),
    toggleArrows: () => setArrows((a) => !a),
    toggleThreats: () => setThreats((t) => !t),
  };
}

export type ReviewController = ReturnType<typeof useGameReview>;
