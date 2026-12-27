import type { Color } from "chess.js";
import { LABELS } from "@/lib/review/coach";
import { CLASSIFICATIONS, type Classification, type GameReview } from "@/lib/review/types";
import { classColor, ClassIcon } from "./icons";

const ROW = "grid grid-cols-[minmax(0,1fr)_4.5rem_1.75rem_4.5rem] items-center gap-x-1.5 px-3";

export function SummaryMatrix({ review }: { review: GameReview }) {
  const { w, b } = review.summary;
  const rows = [
    { label: "Accuracy", values: [w.accuracy.toFixed(1), b.accuracy.toFixed(1)], unit: "%" },
    { label: "Game rating", values: [w.rating, b.rating], unit: "", note: "est." },
  ];
  return (
    <section aria-label="Accuracy and rating">
      <div className={`${ROW} py-2 text-center text-xs font-semibold text-ink-2`}>
        <span />
        <span>White</span>
        <span />
        <span>Black</span>
      </div>
      {rows.map((r) => (
        <div key={r.label} className={`${ROW} py-1`}>
          <span className="text-sm font-semibold">
            {r.label} {r.note && <span className="font-normal text-ink-3" title="Rough estimate based on accuracy only">{r.note}</span>}
          </span>
          {r.values.map((v, i) => (
            <span
              key={i}
              className={`rounded-md border border-line py-1.5 text-center text-base font-bold tabular-nums ${
                i === 0 ? "col-start-2 bg-[#f4f3f0] text-[#26231f]" : "col-start-4 bg-[#403d39] text-white"
              }`}
            >
              {v}
              {r.unit && <span className="text-xs font-semibold">{r.unit}</span>}
            </span>
          ))}
        </div>
      ))}
    </section>
  );
}

interface BreakdownProps {
  review: GameReview;
  active?: { color: Color; classification: Classification };
  onJump: (color: Color, c: Classification) => void;
}

export function ClassificationBreakdown({ review, active, onJump }: BreakdownProps) {
  const count = (color: Color, c: Classification) => {
    const n = review.summary[color].counts[c];
    const isActive = active?.color === color && active.classification === c;
    return (
      <button
        type="button"
        disabled={n === 0}
        onClick={() => onJump(color, c)}
        aria-label={`${color === "w" ? "White" : "Black"}: ${n} ${LABELS[c]}${n ? ", go to next" : ""}`}
        className={`h-7 rounded text-sm font-bold tabular-nums transition-colors enabled:hover:bg-hover disabled:font-medium disabled:text-ink-3 ${isActive ? "bg-raised" : ""}`}
        style={isActive ? { boxShadow: `inset 0 0 0 1.5px ${classColor(c)}` } : undefined}
      >
        {n}
      </button>
    );
  };
  return (
    <section aria-label="Move classification" className="mt-2 border-t border-line py-2">
      {CLASSIFICATIONS.map((c) => (
        <div key={c} className={ROW}>
          <span className="text-sm">{LABELS[c]}</span>
          {count("w", c)}
          <span className="grid place-items-center">
            <ClassIcon type={c} size={20} />
          </span>
          {count("b", c)}
        </div>
      ))}
    </section>
  );
}
