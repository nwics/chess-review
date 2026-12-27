import { useEffect, useRef } from "react";
import { formatScore } from "@/lib/review/score";
import type { Frame, GameReview } from "@/lib/review/types";
import { ClassIcon } from "./icons";

interface Props {
  frames: Frame[];
  review: GameReview | null;
  ply: number;
  onSeek: (ply: number) => void;
}

export function MoveList({ frames, review, ply, onSeek }: Props) {
  const listRef = useRef<HTMLOListElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);

  // Scroll only the list, never the page.
  useEffect(() => {
    const list = listRef.current;
    const item = activeRef.current;
    if (!list) return;
    const offset = item ? item.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop : 0;
    list.scrollTo({ top: offset - list.clientHeight / 2 + 16, behavior: "smooth" });
  }, [ply]);

  const cell = (p: number) => {
    const move = frames[p]?.move;
    if (!move) return <span />;
    const reviewed = review?.moves[p - 1];
    const active = p === ply;
    return (
      <button
        ref={active ? activeRef : undefined}
        type="button"
        aria-current={active ? "step" : undefined}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => onSeek(p)}
        className={`flex h-8 min-w-0 items-center gap-1.5 rounded px-1.5 text-left text-sm font-semibold transition-colors focus-visible:-outline-offset-2 ${
          active ? "bg-hover shadow-[inset_0_-2px_0_var(--ink-3)]" : "hover:bg-raised"
        }`}
      >
        <span className="size-[18px] shrink-0">{reviewed && <ClassIcon type={reviewed.classification} label />}</span>
        <span className="flex-1 truncate">{move.san}</span>
        {reviewed && <span className="text-xs font-medium text-ink-3 tabular-nums">{formatScore(reviewed.score)}</span>}
      </button>
    );
  };

  return (
    <ol ref={listRef} aria-label="Moves" className="scroll-thin h-full overflow-y-auto px-3 py-2 max-lg:max-h-72">
      {Array.from({ length: Math.ceil((frames.length - 1) / 2) }, (_, i) => (
        <li key={i} className="grid grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)] items-center gap-1 py-px">
          <span className="text-sm text-ink-3 tabular-nums">{i + 1}.</span>
          {cell(i * 2 + 1)}
          {cell(i * 2 + 2)}
        </li>
      ))}
    </ol>
  );
}
