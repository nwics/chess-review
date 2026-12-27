import type { Color } from "chess.js";
import type { GameRecord, PositionEval } from "./types";

const KEY = "bestway:last-game";

export interface SavedGame {
  game: GameRecord;
  side: Color;
  /** Evaluations by FEN; missing until the analysis has finished. */
  evals?: Record<string, PositionEval>;
}

export function loadGame(): SavedGame | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return saved?.game?.pgn ? saved : null;
  } catch {
    return null;
  }
}

/** Storage can be full or blocked; the review works without it. */
export function saveGame(saved: SavedGame | null) {
  try {
    if (saved) localStorage.setItem(KEY, JSON.stringify(saved));
    else localStorage.removeItem(KEY);
  } catch {}
}
