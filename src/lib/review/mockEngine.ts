import type { AnalysisEngine, PositionEval } from "./types";

/** Replays stored evaluations, with a small delay so the progress UI is visible. */
export function createMockEngine(table: Record<string, PositionEval>, delayMs = 30): AnalysisEngine {
  return {
    name: "Stockfish 19 (recorded)",
    async evaluate(fen, signal) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      signal?.throwIfAborted();
      const found = table[fen];
      if (!found) throw new Error(`No recorded evaluation for ${fen}`);
      return found;
    },
  };
}
