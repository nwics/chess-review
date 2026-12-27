"use client";

import type { Color } from "chess.js";
import { useCallback, useEffect, useState } from "react";
import { operaGame, operaGameAnalysis } from "@/data/opera-game";
import { createRecordedEngine } from "@/lib/review/recordedEngine";
import { createStockfishEngine } from "@/lib/review/stockfishEngine";
import { loadGame, saveGame } from "@/lib/review/storage";
import type { AnalysisEngine, GameRecord, GameReview as Review } from "@/lib/review/types";
import { GameReview } from "./GameReview";
import { ImportDialog } from "./ImportDialog";

interface Session {
  id: number;
  game: GameRecord;
  side: Color;
  engine: AnalysisEngine;
  imported: boolean;
}

const stockfish = createStockfishEngine();
const SAMPLE: Session = {
  id: 0,
  game: operaGame,
  side: "w",
  engine: createRecordedEngine(operaGameAnalysis, stockfish, 30),
  imported: false,
};

export function GameReviewApp() {
  const [session, setSession] = useState(SAMPLE);
  const [importing, setImporting] = useState(false);

  // Bring back the last imported game after a reload.
  useEffect(() => {
    const saved = loadGame();
    if (!saved) return;
    const engine = saved.evals ? createRecordedEngine(saved.evals, stockfish) : stockfish;
    setSession({ id: Date.now(), game: saved.game, side: saved.side, engine, imported: true });
  }, []);

  const importGame = (game: GameRecord, side: Color) => {
    saveGame({ game, side });
    setSession({ id: Date.now(), game, side, engine: stockfish, imported: true });
    setImporting(false);
  };

  const openSample = () => {
    saveGame(null);
    setSession({ ...SAMPLE, id: Date.now() });
    setImporting(false);
  };

  const onReviewed = useCallback(
    (review: Review) => {
      if (!session.imported) return;
      const evals = Object.fromEntries(review.frames.map((f, i) => [f.fen, review.evals[i]]));
      saveGame({ game: session.game, side: session.side, evals });
    },
    [session],
  );

  return (
    <>
      <GameReview
        key={session.id}
        game={session.game}
        engine={session.engine}
        side={session.side}
        onImport={() => setImporting(true)}
        onReviewed={onReviewed}
      />
      {importing && (
        <ImportDialog onImport={importGame} onSample={session.imported ? openSample : undefined} onClose={() => setImporting(false)} />
      )}
    </>
  );
}
