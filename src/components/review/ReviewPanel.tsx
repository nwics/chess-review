import type { ReactNode } from "react";
import type { ReviewController, Tab } from "@/hooks/useGameReview";
import { CoachCard } from "./CoachCard";
import { ControlBar } from "./ControlBar";
import { EvalGraph } from "./EvalGraph";
import { Icon, type IconName } from "./icons";
import { MoveList } from "./MoveList";
import { ClassificationBreakdown, SummaryMatrix } from "./ReportTab";

function HeaderButton({ icon, label, onClick, disabled }: { icon: IconName; label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="grid size-9 place-items-center rounded-md text-ink-2 transition-colors enabled:hover:bg-raised enabled:hover:text-ink disabled:opacity-30"
    >
      <Icon name={icon} />
    </button>
  );
}

const TABS: { id: Tab; label: string }[] = [
  { id: "report", label: "Report" },
  { id: "moves", label: "Moves" },
];

interface Props {
  c: ReviewController;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  onClose?: () => void;
  onImport?: () => void;
}

export function ReviewPanel({ c, theme, onToggleTheme, onClose, onImport }: Props) {
  const { review, mode, tab, ply } = c;
  const back = () => {
    if (mode.kind !== "game") c.exitMode();
    else if (tab === "moves") c.setTab("report");
    else c.seek(0);
  };

  let status: ReactNode;
  if (review) {
    status = (
      <span className="flex items-center gap-1 text-xs font-bold tabular-nums" role="img" aria-label={`Accuracy: White ${review.summary.w.accuracy.toFixed(1)}, Black ${review.summary.b.accuracy.toFixed(1)}`}>
        <span className="rounded bg-[#f4f3f0] px-1.5 py-1 text-[#26231f] ring-1 ring-line">{review.summary.w.accuracy.toFixed(1)}</span>
        <span className="rounded bg-[#403d39] px-1.5 py-1 text-white ring-1 ring-line">{review.summary.b.accuracy.toFixed(1)}</span>
      </span>
    );
  } else if (!c.error) {
    status = <span className="text-xs font-semibold text-ink-2 tabular-nums">{Math.round(c.progress * 100)}%</span>;
  }

  return (
    <aside
      aria-label="Game review"
      className="flex min-h-0 w-full flex-col rounded-lg border border-line bg-surface max-lg:rounded-none max-lg:border-x-0 lg:w-(--panel)"
    >
      <header className="relative flex h-13 shrink-0 items-center gap-1 border-b border-line px-2">
        <HeaderButton icon="back" label="Back" onClick={back} disabled={mode.kind === "game" && tab === "report" && ply === 0} />
        <h1 className="flex-1 text-base font-bold">Game Review</h1>
        {status}
        {onImport && <HeaderButton icon="import" label="Import PGN" onClick={onImport} />}
        <HeaderButton icon={theme === "dark" ? "sun" : "moon"} label={`Use ${theme === "dark" ? "light" : "dark"} theme`} onClick={onToggleTheme} />
        {onClose && <HeaderButton icon="close" label="Close review" onClick={onClose} />}
        {!review && !c.error && (
          <div
            role="progressbar"
            aria-label="Analysis progress"
            aria-valuenow={Math.round(c.progress * 100)}
            className="absolute inset-x-0 -bottom-px h-0.5 origin-left bg-(--c-best) transition-transform"
            style={{ transform: `scaleX(${c.progress})` }}
          />
        )}
      </header>

      <CoachCard c={c} onImport={onImport} />

      <div className="shrink-0 px-1.5 pt-3">
        {review ? (
          <EvalGraph review={review} ply={ply} onSeek={c.seek} onPreview={c.preview} />
        ) : (
          <div className="mx-1.5 h-20 rounded bg-raised" />
        )}
      </div>

      <div role="group" aria-label="View" className="mt-2 flex shrink-0 border-b border-line px-3">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tab === t.id}
            onClick={() => c.setTab(t.id)}
            className={`-mb-px flex-1 border-b-2 py-2 text-sm font-bold transition-colors ${
              tab === t.id ? "border-(--c-best) text-ink" : "border-transparent text-ink-3 hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1">
        {tab === "moves" ? (
          <MoveList frames={c.frames} review={review} ply={ply} onSeek={c.seek} />
        ) : (
          <div className="scroll-thin h-full overflow-y-auto">
            {review ? (
              <>
                <SummaryMatrix review={review} />
                <ClassificationBreakdown
                  review={review}
                  active={c.moveReview && { color: c.moveReview.move.color, classification: c.moveReview.classification }}
                  onJump={c.jumpToClass}
                />
              </>
            ) : (
              <p className="p-6 text-center text-sm text-ink-2">{c.error ? "No report available." : "The report appears when the analysis is done."}</p>
            )}
          </div>
        )}
      </div>

      <ControlBar c={c} />
    </aside>
  );
}
