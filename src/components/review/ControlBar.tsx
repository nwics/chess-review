import type { ReviewController } from "@/hooks/useGameReview";
import { Icon, type IconName } from "./icons";

interface ItemProps {
  icon: IconName;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  pressed?: boolean;
  big?: boolean;
}

function Item({ icon, label, onClick, disabled, pressed, big }: ItemProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      disabled={disabled}
      // Keep Space free for play/pause after a mouse click.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`grid h-10 min-w-0 place-items-center rounded-md transition-colors enabled:hover:bg-hover disabled:opacity-35 ${
        big ? "flex-[1.35] bg-raised" : "flex-1"
      } ${pressed === true ? "text-ink shadow-[inset_0_-2px_0_var(--c-best)]" : pressed === false ? "text-ink-3" : "text-ink"}`}
    >
      <Icon name={icon} />
    </button>
  );
}

export function ControlBar({ c }: { c: ReviewController }) {
  const inLine = c.mode.kind === "line";
  const atEnd = c.mode.kind === "line" ? c.mode.step >= c.line.length - 1 : c.ply === c.last;
  return (
    <div
      role="toolbar"
      aria-label="Playback"
      className="flex shrink-0 items-center gap-1 border-t border-line bg-surface p-2 max-lg:sticky max-lg:bottom-0 max-lg:z-40"
    >
      <Item icon="first" label="First move (Home)" onClick={() => c.seek(0)} disabled={c.ply === 0} big />
      <Item icon="prev" label="Previous move (Left arrow)" onClick={c.prev} disabled={c.ply === 0} big />
      <Item icon={c.playing ? "pause" : "play"} label={c.playing ? "Pause (Space)" : "Play (Space)"} onClick={c.togglePlay} big />
      <Item icon="next" label="Next move (Right arrow)" onClick={c.next} disabled={atEnd} big />
      <Item icon="last" label="Last move (End)" onClick={() => c.seek(c.last)} disabled={!inLine && c.ply === c.last} big />
      <span aria-hidden className="mx-0.5 h-6 w-px bg-line" />
      <Item icon="flip" label="Flip board (F)" onClick={c.flip} />
      <Item icon={c.sound ? "sound" : "mute"} label="Sound" onClick={c.toggleSound} pressed={c.sound} />
      <Item icon="arrow" label="Show arrows" onClick={c.toggleArrows} pressed={c.arrows} />
      <Item icon="threat" label="Show threats" onClick={c.toggleThreats} pressed={c.threats} />
    </div>
  );
}
