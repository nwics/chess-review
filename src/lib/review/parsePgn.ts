import { Chess, DEFAULT_POSITION } from "chess.js";
import type { GameRecord, Player } from "./types";

export class PgnError extends Error {}

/** Splits a file that may hold many games. */
export function splitPgn(text: string): string[] {
  const clean = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
  if (!clean) return [];
  // A new game starts at a tag that follows anything but another tag.
  const games: string[][] = [[]];
  let inMoves = false;
  for (const line of clean.split("\n")) {
    const isTag = /^\s*\[\w+\s+"/.test(line);
    if (isTag && inMoves) {
      games.push([]);
      inMoves = false;
    } else if (!isTag && line.trim()) inMoves = true;
    games[games.length - 1].push(line);
  }
  return games.map((g) => g.join("\n").trim());
}

const known = (value?: string) => (value && !/^[?.\s]*$/.test(value) ? value : undefined);

export function describePgn(pgn: string): string {
  const tag = (name: string) => known(pgn.match(new RegExp(`\\[${name}\\s+"([^"]*)"`))?.[1]);
  const date = tag("UTCDate") ?? tag("Date");
  return [`${tag("White") ?? "White"} vs ${tag("Black") ?? "Black"}`, tag("Result"), date?.replace(/\.\?\?/g, "")]
    .filter(Boolean)
    .join(", ");
}

const epd = (fen: string) => fen.split(" ").slice(0, 3).join(" ");

/** `openings` maps the first three FEN fields to an opening name. */
export function parsePgn(pgn: string, openings: Record<string, string> = {}): GameRecord {
  const chess = new Chess();
  try {
    chess.loadPgn(pgn);
  } catch (e) {
    const reason = e instanceof Error ? e.message : "";
    const illegal = reason.match(/Invalid move in PGN: (.+)/)?.[1];
    throw new PgnError(
      illegal
        ? `The move ${illegal} is not legal in this game. Check that the PGN is complete.`
        : "This doesn't look like a valid PGN. Paste the whole text, including the moves.",
    );
  }
  const moves = chess.history({ verbose: true });
  if (!moves.length) throw new PgnError("No moves found. Paste the whole PGN, including the moves.");
  if (moves[0].before !== DEFAULT_POSITION) {
    throw new PgnError("Only games from the standard starting position are supported.");
  }

  let bookPlies = 0;
  let opening = "";
  moves.forEach((m, i) => {
    const name = openings[epd(m.after)];
    if (name) [bookPlies, opening] = [i + 1, name];
  });

  const h = chess.getHeaders();
  const player = (color: "White" | "Black"): Player => ({
    name: known(h[color]) ?? color,
    rating: Number(h[`${color}Elo`]) || undefined,
  });
  const mate = chess.isCheckmate() ? (chess.turn() === "w" ? "0-1" : "1-0") : "*";
  return {
    white: player("White"),
    black: player("Black"),
    event: [known(h.Event), known(h.UTCDate) ?? known(h.Date)].filter(Boolean).join(", "),
    result: h.Result && h.Result !== "*" ? h.Result : mate,
    opening: opening || known(h.Opening) || "Unknown opening",
    bookPlies,
    pgn,
  };
}
