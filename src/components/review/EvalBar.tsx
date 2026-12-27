import { formatScore, winPercent } from "@/lib/review/score";
import type { Score } from "@/lib/review/types";

export function EvalBar({ score, flipped }: { score: Score; flipped: boolean }) {
  const white = winPercent(score);
  // Keep a sliver of the losing color visible until the game is decided.
  const share = score.kind === "cp" ? Math.min(96, Math.max(4, white)) : white;
  const whiteLeads = white >= 50;
  const label = formatScore(score);
  const atBottom = whiteLeads !== flipped;
  return (
    <div
      role="meter"
      aria-label="Evaluation"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(white)}
      aria-valuetext={label}
      className="relative h-full overflow-hidden rounded bg-(--eval-black)"
    >
      <div
        className="absolute inset-0 origin-bottom bg-(--eval-white) transition-transform duration-500 ease-out"
        style={{ transform: flipped ? `translateY(${share - 100}%)` : `translateY(${100 - share}%)` }}
      />
      <span
        className={`absolute inset-x-0 text-center text-[11px] font-bold tabular-nums ${atBottom ? "bottom-1.5" : "top-1.5"} ${
          whiteLeads ? "text-[#33302c]" : "text-white"
        }`}
      >
        {label}
      </span>
    </div>
  );
}
