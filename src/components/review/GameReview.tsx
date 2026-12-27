"use client";

import type { Color } from "chess.js";
import { useState } from "react";
import { useGameReview, type ReviewController } from "@/hooks/useGameReview";
import type { AnalysisEngine, GameRecord, GameReview as Review } from "@/lib/review/types";
import { Board, type ArrowKind, type BoardArrow } from "./Board";
import { EvalBar } from "./EvalBar";
import { PlayerStrip } from "./PlayerStrip";
import { ReviewPanel } from "./ReviewPanel";

const ARROW_LABELS: Record<ArrowKind, string> = {
  user: "Played",
  best: "Best",
  pv: "Next best",
  threat: "Threat",
};

function boardArrows(c: ReviewController): BoardArrow[] {
  const { review, mode, shownPly, frames } = c;
  const list: BoardArrow[] = [];
  if (!review || mode.kind === "retry") return list;
  if (mode.kind === "line") {
    if (!c.arrows) return list;
    const next = c.line[mode.step + 1]?.move;
    list.push({ kind: mode.step === 0 ? "best" : "pv", uci: c.line[mode.step].move!.uci });
    if (next && mode.step === 0) list.push({ kind: "pv", uci: next.uci });
    return list;
  }
  const evaluation = review.evals[shownPly];
  if (c.arrows) {
    const reply = evaluation.lines[0]?.pv[0];
    if (reply) list.push({ kind: "pv", uci: reply });
    const played = frames[shownPly].move;
    if (played) {
      const { bestUci, classification } = review.moves[shownPly - 1];
      // When the best move was played, the square highlight and badge already say so.
      if (bestUci !== played.uci && classification !== "book") {
        list.push({ kind: "user", uci: played.uci }, { kind: "best", uci: bestUci });
      }
    }
  }
  if (c.threats && evaluation.threat) list.push({ kind: "threat", uci: evaluation.threat });
  return list;
}

interface Props {
  game: GameRecord;
  /** Must keep its identity between renders; a new engine restarts the analysis. */
  engine: AnalysisEngine;
  coordinates?: boolean;
  /** Side shown at the bottom when the review opens. */
  side?: Color;
  onClose?: () => void;
  onImport?: () => void;
  onReviewed?: (review: Review) => void;
}

export function GameReview({ game, engine, coordinates, side, onClose, onImport, onReviewed }: Props) {
  const c = useGameReview(game, engine, { side, onReviewed });
  const [theme, setTheme] = useState<"dark" | "light">(() =>
    typeof document !== "undefined" && document.documentElement.dataset.theme === "light" ? "light" : "dark",
  );
  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    setTheme(next);
  };

  const { mode, frame, flipped } = c;
  const arrows = boardArrows(c);
  const top = flipped ? "w" : "b";
  const bottom = flipped ? "b" : "w";

  let classification = mode.kind === "game" ? c.review?.moves[c.shownPly - 1]?.classification : undefined;
  if (mode.kind === "line" && mode.step === 0) classification = "best";
  if (mode.kind === "retry" && mode.verdict && mode.verdict !== "checking") classification = ({ best: "best", good: "excellent", wrong: "miss" } as const)[mode.verdict];
  const trying = mode.kind === "retry" && !mode.verdict;

  return (
    <main className="review flex min-h-dvh flex-col items-center gap-3 pt-2 lg:h-dvh lg:flex-row lg:items-stretch lg:justify-center lg:gap-6 lg:p-4">
      <div className="grid grid-cols-[var(--bar)_var(--board)] content-center gap-x-2 gap-y-1">
        <div className="col-start-2">
          <PlayerStrip game={game} frame={frame} color={top} />
        </div>
        <div className="col-start-1 row-start-2">
          <EvalBar score={c.score} flipped={flipped} />
        </div>
        <div className="col-start-2 row-start-2 h-(--board)">
          <Board
            frame={frame}
            flipped={flipped}
            arrows={arrows}
            classification={classification}
            coordinates={coordinates}
            hintSquare={mode.kind === "retry" && mode.hint ? c.moveReview?.bestUci.slice(0, 2) : undefined}
            onMove={trying ? c.attemptMove : undefined}
          />
        </div>
        <div className="col-start-2 flex items-center justify-between gap-3">
          <PlayerStrip game={game} frame={frame} color={bottom} />
          <ul aria-label="Arrow colors" className="grid shrink-0 grid-cols-2 gap-x-3 text-xs text-ink-2 sm:flex">
            {arrows.map((a) => (
              <li key={a.kind} className="flex items-center gap-1.5">
                <span aria-hidden className="h-1 w-3.5 rounded-full" style={{ background: `var(--arrow-${a.kind})` }} />
                {ARROW_LABELS[a.kind]}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <ReviewPanel c={c} theme={theme} onToggleTheme={toggleTheme} onClose={onClose} onImport={onImport} />
    </main>
  );
}
