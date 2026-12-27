import { useId, useMemo, useRef, useState, type PointerEvent } from "react";
import { LABELS } from "@/lib/review/coach";
import { formatScore, winPercent } from "@/lib/review/score";
import type { Classification, GameReview } from "@/lib/review/types";
import { classColor, ClassIcon } from "./icons";

const MARKED: Classification[] = ["brilliant", "great", "inaccuracy", "mistake", "miss", "blunder"];
export const moveNumber = (ply: number) => `${Math.ceil(ply / 2)}${ply % 2 ? "." : "..."}`;

interface Props {
  review: GameReview;
  ply: number;
  onSeek: (ply: number) => void;
  /** Hovering previews a position; null restores the current one. */
  onPreview: (ply: number | null) => void;
}

/** White's winning chances per ply: above the center line White is better. */
export function EvalGraph({ review, ply, onSeek, onPreview }: Props) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const last = review.scores.length - 1;
  const points = useMemo(() => review.scores.map((s, i) => ({ x: (i / last) * 100, y: 100 - winPercent(s) })), [review, last]);
  const curve = points.map((p) => `${p.x},${p.y}`).join(" ");
  const area = `0,50 ${curve} 100,50`;

  const plyAt = (e: PointerEvent) => {
    const rect = ref.current!.getBoundingClientRect();
    return Math.min(last, Math.max(0, Math.round(((e.clientX - rect.left) / rect.width) * last)));
  };
  const leave = () => {
    setHover(null);
    onPreview(null);
  };

  const tip = hover === null ? null : { ...points[hover], move: review.moves[hover - 1], score: review.scores[hover] };

  return (
    <div className="relative px-1.5">
      <div
        ref={ref}
        role="slider"
        tabIndex={0}
        aria-label="Evaluation graph. Use the arrow keys to move through the game."
        aria-valuemin={0}
        aria-valuemax={last}
        aria-valuenow={ply}
        aria-valuetext={`${ply ? `${moveNumber(ply)} ${review.moves[ply - 1].move.san}` : "Start"}, ${formatScore(review.scores[ply])}`}
        className="relative h-20 cursor-pointer touch-pan-y"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          onSeek(plyAt(e));
        }}
        onPointerMove={(e) => {
          const target = plyAt(e);
          setHover(target);
          if (e.buttons & 1) onSeek(target);
          else if (e.pointerType === "mouse") onPreview(target);
        }}
        onPointerUp={(e) => e.pointerType !== "mouse" && leave()}
        onPointerLeave={leave}
        onPointerCancel={leave}
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full rounded" aria-hidden>
          <clipPath id={`${id}t`}>
            <rect width="100" height="50" />
          </clipPath>
          <clipPath id={`${id}b`}>
            <rect y="50" width="100" height="50" />
          </clipPath>
          <rect width="100" height="100" fill="var(--graph-bg)" />
          <polygon points={area} fill="var(--eval-white)" clipPath={`url(#${id}t)`} />
          <polygon points={area} fill="var(--graph-black)" clipPath={`url(#${id}b)`} />
          <line x1="0" x2="100" y1="50" y2="50" stroke="var(--graph-axis)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        </svg>
        <span
          aria-hidden
          className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-[#2f8fd8]"
          style={{ left: `${points[ply].x}%` }}
        />
        {tip && <span aria-hidden className="absolute inset-y-0 w-px bg-[#2f8fd8]/70" style={{ left: `${tip.x}%` }} />}
        {review.moves
          .filter((m) => MARKED.includes(m.classification) || m.ply === ply || m.ply === hover)
          .map((m) => (
            <span
              key={m.ply}
              aria-hidden
              data-marker={m.classification}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-[#2b2926] ${m.ply === (hover ?? ply) ? "z-10 size-3" : "size-2"}`}
              style={{ left: `${points[m.ply].x}%`, top: `${Math.min(94, Math.max(6, points[m.ply].y))}%`, background: classColor(m.classification) }}
            />
          ))}
      </div>
      {tip && (
        <div
          role="presentation"
          className="pointer-events-none absolute top-full z-30 mt-1 flex -translate-x-1/2 items-center gap-1.5 rounded-md border border-line bg-raised px-2 py-1 text-xs font-semibold whitespace-nowrap shadow-lg"
          style={{ left: `clamp(5.5rem, ${tip.x}%, 100% - 5.5rem)` }}
        >
          {tip.move && <ClassIcon type={tip.move.classification} size={14} />}
          <span>{tip.move ? `${moveNumber(tip.move.ply)} ${tip.move.move.san}` : "Start"}</span>
          {tip.move && <span className="font-medium text-ink-2">{LABELS[tip.move.classification]}</span>}
          <span className="tabular-nums">{formatScore(tip.score)}</span>
        </div>
      )}
    </div>
  );
}
