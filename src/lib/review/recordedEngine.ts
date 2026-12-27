import type { AnalysisEngine, PositionEval } from "./types";

/** Replays stored evaluations and asks `fallback` about any other position. */
export function createRecordedEngine(table: Record<string, PositionEval>, fallback?: AnalysisEngine, delayMs = 0): AnalysisEngine {
  return {
    name: "Recorded analysis",
    async evaluate(fen, signal) {
      const found = table[fen];
      if (!found) {
        if (fallback) return fallback.evaluate(fen, signal);
        throw new Error(`No recorded evaluation for ${fen}`);
      }
      if (delayMs) await new Promise((resolve) => setTimeout(resolve, delayMs));
      signal?.throwIfAborted();
      return found;
    },
  };
}
