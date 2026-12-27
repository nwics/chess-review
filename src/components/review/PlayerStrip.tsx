import type { Color } from "chess.js";
import { asset } from "@/lib/asset";
import { capturedBy } from "@/lib/review/timeline";
import type { Frame, GameRecord } from "@/lib/review/types";

export function PlayerStrip({ game, frame, color }: { game: GameRecord; frame: Frame; color: Color }) {
  const player = color === "w" ? game.white : game.black;
  const { pieces, lead } = capturedBy(frame, color);
  const enemy = color === "w" ? "b" : "w";
  const toMove = frame.fen.split(" ")[1] === color;
  return (
    <div className="flex h-10 min-w-0 items-center gap-2.5">
      <span
        className={`grid size-8 shrink-0 place-items-center rounded ${color === "w" ? "bg-[#f4f3f0]" : "bg-[#5a554e]"}`}
      >
        <img src={asset(`/pieces/${color}K.svg`)} alt={color === "w" ? "White" : "Black"} className="size-6" />
      </span>
      <div className="min-w-0 leading-tight">
        <p className="flex items-center gap-1.5 text-sm font-semibold">
          <span className="truncate">{player.name}</span>
          {player.rating && <span className="font-normal text-ink-2">({player.rating})</span>}
          {toMove && <span className="size-1.5 shrink-0 rounded-full bg-(--c-best)" title="To move" />}
        </p>
        <div className="flex h-4 items-center" aria-label={`${pieces.length} pieces captured${lead ? `, ahead by ${lead}` : ""}`} role="img">
          {pieces.map((t, i) => (
            <img
              key={i}
              src={asset(`/pieces/${enemy}${t.toUpperCase()}.svg`)}
              alt=""
              className={`size-4 ${i && pieces[i - 1] === t ? "-ml-2" : "-ml-0.5"} ${enemy === "b" ? "rounded-full in-data-[theme=dark]:brightness-0 in-data-[theme=dark]:invert-[.62]" : ""}`}
            />
          ))}
          {lead > 0 && <span className="ml-1.5 text-xs font-medium text-ink-3">+{lead}</span>}
        </div>
      </div>
    </div>
  );
}
