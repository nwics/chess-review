import type { Color } from "chess.js";
import { useEffect, useMemo, useRef, useState } from "react";
import { describePgn, parsePgn, PgnError, splitPgn } from "@/lib/review/parsePgn";
import type { GameRecord } from "@/lib/review/types";
import { Button } from "./Button";
import { Icon } from "./icons";

const MAX_BYTES = 5_000_000;
const MAX_LISTED = 200;

interface Props {
  onImport: (game: GameRecord, side: Color) => void;
  onSample?: () => void;
  onClose: () => void;
}

export function ImportDialog({ onImport, onSample, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const [index, setIndex] = useState(0);
  const [side, setSide] = useState<Color>("w");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const games = useMemo(() => splitPgn(text), [text]);

  useEffect(() => {
    const el = dialog.current;
    if (!el?.open) el?.showModal();
    el?.querySelector("textarea")?.focus();
  }, []);

  const update = (value: string) => {
    setText(value);
    setIndex(0);
    setError(null);
  };

  const readFile = async (file?: File) => {
    if (!file) return;
    if (file.size > MAX_BYTES) return setError("That file is larger than 5 MB. Export fewer games and try again.");
    try {
      update(await file.text());
    } catch {
      setError("That file could not be read.");
    }
  };

  const submit = async () => {
    if (!games[index]) return setError("Paste a PGN or choose a file first.");
    setBusy(true);
    try {
      const openings = (await import("@/data/openings.json")).default as Record<string, string>;
      onImport(parsePgn(games[index], openings), side);
    } catch (e) {
      setError(e instanceof PgnError ? e.message : "The game could not be imported. Please try again.");
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="import-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className="m-auto w-[min(34rem,calc(100vw-1.5rem))] rounded-lg border border-line bg-surface text-ink shadow-2xl backdrop:bg-black/60"
    >
      <form
        className="flex flex-col gap-4 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void readFile(e.dataTransfer.files[0]);
        }}
      >
        <div className="flex items-center justify-between">
          <h2 id="import-title" className="text-lg font-bold">
            Import a game
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
            className="grid size-9 place-items-center rounded-md text-ink-2 hover:bg-raised hover:text-ink"
          >
            <Icon name="close" />
          </button>
        </div>

        <div>
          <label htmlFor="pgn" className="text-sm font-semibold">
            PGN
          </label>
          <p id="pgn-help" className="mb-1.5 text-sm text-ink-2">
            Paste it here, or drop a .pgn file. On Chess.com, open the game and use Share, then PGN.
          </p>
          <textarea
            id="pgn"
            spellCheck={false}
            aria-describedby={error ? "pgn-help pgn-error" : "pgn-help"}
            aria-invalid={!!error}
            value={text}
            onChange={(e) => update(e.target.value)}
            placeholder={'[White "You"]\n[Black "Opponent"]\n\n1. e4 e5 2. Nf3 Nc6 ...'}
            className={`scroll-thin block h-44 w-full resize-y rounded-md border bg-bg p-3 font-mono text-[13px] leading-relaxed placeholder:text-ink-3 ${
              dragging ? "border-(--c-best)" : "border-line"
            }`}
          />
          <label className="mt-2 inline-flex h-9 cursor-pointer items-center rounded-md bg-raised px-3 text-sm font-bold hover:bg-hover has-focus-visible:outline-2 has-focus-visible:outline-[#6db3ee]">
            Choose File
            <input
              type="file"
              accept=".pgn,.txt"
              className="sr-only"
              onChange={(e) => {
                void readFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
        </div>

        {games.length > 1 && (
          <label className="text-sm font-semibold">
            Game ({games.length} found)
            <select
              value={index}
              onChange={(e) => {
                setIndex(Number(e.target.value));
                setError(null);
              }}
              className="mt-1.5 block h-10 w-full rounded-md border border-line bg-bg px-2 font-normal"
            >
              {games.slice(0, MAX_LISTED).map((g, i) => (
                <option key={i} value={i}>
                  {i + 1}. {describePgn(g)}
                </option>
              ))}
            </select>
            {games.length > MAX_LISTED && <span className="font-normal text-ink-2">Showing the first {MAX_LISTED}.</span>}
          </label>
        )}

        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">You played</legend>
          <div className="grid grid-cols-2 gap-2">
            {(["w", "b"] as const).map((c) => (
              <label
                key={c}
                className="flex h-10 cursor-pointer items-center gap-2 rounded-md border border-line px-3 text-sm font-semibold hover:bg-raised has-checked:border-(--c-best) has-checked:bg-raised has-focus-visible:outline-2 has-focus-visible:outline-[#6db3ee]"
              >
                <input type="radio" name="side" className="sr-only" checked={side === c} onChange={() => setSide(c)} />
                <span className={`size-4 rounded-full ring-1 ring-ink-3 ${c === "w" ? "bg-[#f4f3f0]" : "bg-[#1a1816]"}`} />
                {c === "w" ? "White" : "Black"}
              </label>
            ))}
          </div>
        </fieldset>

        {error && (
          <p id="pgn-error" role="alert" className="rounded-md border border-(--c-blunder) px-3 py-2 text-sm">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2">
          {onSample && (
            <Button onClick={onSample} className="mr-auto">
              Open Sample Game
            </Button>
          )}
          <Button primary type="submit" disabled={busy}>
            Analyze Game
          </Button>
        </div>
      </form>
    </dialog>
  );
}
