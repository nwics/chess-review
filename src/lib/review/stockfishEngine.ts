import { Chess } from "chess.js";
import { asset } from "@/lib/asset";
import type { AnalysisEngine, EngineLine, PositionEval, Score } from "./types";

const SCRIPT = asset("/stockfish/stockfish-19-lite-single.js");
const START_TIMEOUT_MS = 20_000;
const IDLE_MS = 15_000;
const PV_LENGTH = 8;

export interface SearchLimits {
  depth: number;
  movetime: number;
}

/** Parses a UCI "info" line; the score is turned into White's point of view. */
export function parseInfo(line: string, whiteToMove: boolean): { rank: number; line: EngineLine } | null {
  const m = line.match(/^info depth (\d+) .*?\bscore (cp|mate) (-?\d+)(?! (?:lower|upper)bound)\b.* pv (.+)$/);
  if (!m) return null;
  const value = Number(m[3]) * (whiteToMove ? 1 : -1) || 0;
  const score: Score = m[2] === "cp" ? { kind: "cp", value } : { kind: "mate", value };
  const rank = Number(line.match(/ multipv (\d+)/)?.[1] ?? 1);
  return { rank, line: { depth: Number(m[1]), score, pv: m[4].trim().split(/\s+/).slice(0, PV_LENGTH) } };
}

/** The same position with the other side to move, or null when that is illegal. */
export function passTurn(fen: string): string | null {
  if (new Chess(fen).inCheck()) return null;
  const parts = fen.split(" ");
  parts[1] = parts[1] === "w" ? "b" : "w";
  parts[3] = "-";
  return parts.join(" ");
}

class UciWorker {
  private worker = new Worker(SCRIPT);
  private onLine: (line: string) => void = () => {};
  private fail: (e: Error) => void = () => {};
  private ready: Promise<void>;

  constructor() {
    this.worker.onmessage = (e) => String(e.data).split("\n").forEach((l) => this.onLine(l.trim()));
    this.worker.onerror = (e) => {
      e.preventDefault();
      this.fail(new Error("The chess engine could not run in this browser"));
    };
    this.ready = this.start();
  }

  private send(command: string) {
    this.worker.postMessage(command);
  }

  private until(prefix: string, onLine?: (line: string) => void) {
    return new Promise<string>((resolve, reject) => {
      this.fail = reject;
      this.onLine = (line) => (line.startsWith(prefix) ? resolve(line) : onLine?.(line));
    });
  }

  private async start() {
    const timer = setTimeout(() => this.fail(new Error("The chess engine did not start")), START_TIMEOUT_MS);
    try {
      const uciok = this.until("uciok");
      this.send("uci");
      await uciok;
      const readyok = this.until("readyok");
      this.send("setoption name Hash value 16");
      this.send("isready");
      await readyok;
    } finally {
      clearTimeout(timer);
    }
  }

  async search(fen: string, multiPv: number, limits: SearchLimits, signal?: AbortSignal): Promise<EngineLine[]> {
    await this.ready;
    signal?.throwIfAborted();
    const whiteToMove = fen.split(" ")[1] === "w";
    const lines: EngineLine[] = [];
    const stop = () => this.send("stop");
    signal?.addEventListener("abort", stop);
    try {
      const done = this.until("bestmove", (text) => {
        const info = parseInfo(text, whiteToMove);
        if (info) lines[info.rank - 1] = info.line;
      });
      this.send(`setoption name MultiPV value ${multiPv}`);
      this.send(`position fen ${fen}`);
      this.send(`go depth ${limits.depth} movetime ${limits.movetime}`);
      await done;
    } finally {
      signal?.removeEventListener("abort", stop);
    }
    signal?.throwIfAborted();
    return lines.filter(Boolean);
  }

  terminate() {
    this.worker.terminate();
  }
}

/** Stockfish in Web Workers. Workers start on demand and stop when idle. */
export function createStockfishEngine(
  main: SearchLimits = { depth: 16, movetime: 2000 },
  /** Pass null to skip looking for threats. */
  threat: SearchLimits | null = { depth: 10, movetime: 300 },
): AnalysisEngine {
  const cores = typeof navigator === "undefined" ? 2 : navigator.hardwareConcurrency || 2;
  const size = Math.min(4, Math.max(1, Math.floor(cores / 2)));
  const idle: UciWorker[] = [];
  const waiting: ((w: UciWorker) => void)[] = [];
  let alive = 0;
  let idleTimer: ReturnType<typeof setTimeout> | undefined;

  const acquire = (): UciWorker | Promise<UciWorker> => {
    clearTimeout(idleTimer);
    const free = idle.pop();
    if (free) return free;
    if (alive < size) {
      alive++;
      return new UciWorker();
    }
    return new Promise((resolve) => waiting.push(resolve));
  };

  const release = (worker: UciWorker, broken: boolean) => {
    if (broken) {
      worker.terminate();
      alive--;
      const next = waiting.shift();
      if (next) {
        alive++;
        next(new UciWorker());
      }
      return;
    }
    const next = waiting.shift();
    if (next) return next(worker);
    idle.push(worker);
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      idle.splice(0).forEach((w) => {
        w.terminate();
        alive--;
      });
    }, IDLE_MS);
  };

  return {
    name: "Stockfish 19 lite",
    concurrency: size,
    async evaluate(fen, signal): Promise<PositionEval> {
      const worker = await acquire();
      let broken = true;
      try {
        signal?.throwIfAborted();
        const lines = await worker.search(fen, 2, main, signal);
        const passed = threat && passTurn(fen);
        const threats = passed ? await worker.search(passed, 1, threat, signal) : [];
        broken = false;
        return { lines, threat: threats[0]?.pv[0] };
      } catch (e) {
        if (signal?.aborted) broken = false;
        throw e;
      } finally {
        release(worker, broken);
      }
    },
  };
}
