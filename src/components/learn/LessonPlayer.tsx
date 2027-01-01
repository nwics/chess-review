"use client";

import Link from "next/link";
import { useMemo } from "react";
import { AppNav } from "@/components/AppNav";
import { Board, type BoardArrow } from "@/components/review/Board";
import { Button } from "@/components/review/Button";
import { CoachBubble } from "@/components/review/CoachBubble";
import type { Mood } from "@/components/review/CoachAvatar";
import { HeaderButton, ThemeButton } from "@/components/review/HeaderButton";
import { Icon } from "@/components/review/icons";
import { LESSONS, PHASES } from "@/data/lessons";
import { useLesson } from "@/hooks/useLesson";
import type { Lesson } from "@/lib/learn/types";
import { createStockfishEngine } from "@/lib/review/stockfishEngine";
import type { Classification } from "@/lib/review/types";

// Endings need depth: a shallow search sees a win but shuffles instead of making progress.
const engines = {
  opponent: createStockfishEngine({ depth: 40, movetime: 1000 }, null),
  hints: createStockfishEngine({ depth: 40, movetime: 2500 }, null),
};

type LessonState = ReturnType<typeof useLesson>;

const GOALS = { mate: "Give checkmate", promote: "Promote the pawn", draw: "Hold the draw" };

function coach(l: LessonState, lesson: Lesson): { title: string; body: string; mood: Mood; icon?: Classification } {
  const { exercise, status, frame, missed, moveIndex } = l;
  const san = frame.move?.san;
  if (status === "error") return { title: "The engine stopped", body: "Stockfish could not answer. Start this exercise again to continue.", mood: "worried" };
  if (status === "done") return { title: "Solved", body: exercise.done, mood: "happy", icon: "best" };

  if (exercise.kind === "play") {
    if (status === "slip") {
      const body =
        exercise.goal === "draw" ? "After this move the position is lost. Take it back and look for a better defense." : "After this move the win is gone. Take it back and try another way.";
      return { title: `${san} lets it slip`, body, mood: "worried", icon: "mistake" };
    }
    return { title: GOALS[exercise.goal], body: exercise.prompt, mood: "neutral" };
  }

  const note = exercise.notes?.[moveIndex];
  if (missed) {
    const opening = lesson.phase === "opening";
    return {
      title: opening ? `${missed} is not in this line` : `${missed} isn't it`,
      body: opening ? "It may be playable, but this lesson follows one line. Try again." : "There is something stronger. Look at checks, captures and threats.",
      mood: "worried",
      icon: opening ? undefined : "miss",
    };
  }
  if (exercise.guided) {
    // While the other side replies, keep the explanation of the move just played.
    const index = status === "reply" && moveIndex > 0 ? moveIndex - 1 : moveIndex;
    const number = `${Math.floor(index / 2) + 1}${index % 2 ? "..." : "."}`;
    const text = exercise.notes?.[index] ?? note;
    return text ? { title: `${number} ${exercise.moves[index]}`, body: text, mood: "happy" } : { title: lesson.title, body: lesson.summary, mood: "neutral" };
  }
  if (moveIndex > 1) return { title: "Right, keep going", body: "Your opponent answered. What comes next?", mood: "happy", icon: "best" };
  return { title: lesson.side === "w" ? "White to move" : "Black to move", body: exercise.prompt, mood: "neutral" };
}

export function LessonPlayer({ id }: { id: string }) {
  const lesson = useMemo(() => LESSONS.find((x) => x.id === id)!, [id]);
  const l = useLesson(lesson, engines);
  const { exercise, status, index } = l;
  const flipped = lesson.side === "b";
  const nextLesson = LESSONS[LESSONS.indexOf(lesson) + 1];
  const phase = PHASES.find((p) => p.id === lesson.phase)!;
  const lastExercise = index === lesson.exercises.length - 1;

  const arrows: BoardArrow[] = [];
  if (l.guide) arrows.push({ kind: "best", uci: l.guide });
  else if (l.hintLevel === 2 && l.hintUci) arrows.push({ kind: "best", uci: l.hintUci });

  // Badge the learner's own moves only.
  const ownMove = l.frame.move?.color === lesson.side;
  let badge: Classification | undefined;
  if (ownMove && status === "slip") badge = "mistake";
  else if (ownMove && status === "wrong") badge = lesson.phase === "opening" ? undefined : "miss";
  else if (ownMove && exercise.kind === "line") badge = lesson.phase === "opening" ? "book" : "best";

  const played = l.frames.slice(1).map((f) => f.move!);
  const blackStarts = l.frames[0].fen.split(" ")[1] === "b";

  return (
    <main
      className="review flex min-h-dvh flex-col items-center gap-3 pt-2 lg:h-dvh lg:flex-row lg:items-stretch lg:justify-center lg:gap-6 lg:p-4"
      style={{ "--bar": "0px" } as React.CSSProperties}
    >
      <div className="flex flex-col justify-center gap-2">
        <div className="size-(--board)">
          <Board
            frame={l.frame}
            flipped={flipped}
            arrows={arrows}
            classification={badge}
            hintSquare={l.hintLevel === 1 ? l.hintUci?.slice(0, 2) : undefined}
            onMove={status === "turn" ? l.onMove : undefined}
          />
        </div>
        <p className="flex h-5 items-center gap-2 text-sm text-ink-2">
          <span className={`size-3 rounded-full ring-1 ring-ink-3 ${flipped ? "bg-[#1a1816]" : "bg-[#f4f3f0]"}`} />
          You play {flipped ? "Black" : "White"}
          {status === "reply" && <span className="text-ink-3">Opponent is moving…</span>}
        </p>
      </div>

      <aside
        aria-label="Lesson"
        className="flex min-h-0 w-full flex-col rounded-lg border border-line bg-surface max-lg:rounded-none max-lg:border-x-0 lg:w-(--panel)"
      >
        <header className="flex h-13 shrink-0 items-center gap-1 border-b border-line px-2">
          <AppNav current="learn" />
          <HeaderButton icon={l.sound ? "sound" : "mute"} label={l.sound ? "Turn sound off" : "Turn sound on"} onClick={l.toggleSound} />
          <ThemeButton />
        </header>

        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">
          <div className="flex items-center gap-1 px-2 pt-3">
            <Link
              href={`/learn#${lesson.phase}`}
              aria-label="All lessons"
              title="All lessons"
              className="grid size-9 shrink-0 place-items-center rounded-md text-ink-2 hover:bg-raised hover:text-ink"
            >
              <Icon name="back" />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-lg leading-tight font-bold">{lesson.title}</h1>
              <p className="text-sm text-ink-2">{phase.title}</p>
            </div>
          </div>

          <section aria-label="Coach" className="px-3 pt-3">
            <CoachBubble {...coach(l, lesson)} />
            <div className="mt-2.5 flex gap-2 *:flex-1">
              {status === "done" ? (
                <>
                  <Button onClick={l.restart}>Repeat</Button>
                  {!lastExercise ? (
                    <Button primary onClick={() => l.load(index + 1)}>Next Exercise</Button>
                  ) : (
                    <Link
                      href={nextLesson ? `/learn/${nextLesson.id}` : "/learn"}
                      className="grid h-9 place-items-center rounded-md bg-cta px-3 text-sm font-bold whitespace-nowrap text-white shadow-[0_2px_0_var(--cta-edge)] hover:bg-cta-hover"
                    >
                      {nextLesson ? "Next Lesson" : "All Lessons"}
                    </Link>
                  )}
                </>
              ) : status === "slip" ? (
                <>
                  <Button onClick={l.restart}>Start Over</Button>
                  <Button primary onClick={l.takeBack}>Take Back</Button>
                </>
              ) : (
                <>
                  <Button onClick={l.restart} disabled={l.frames.length < 2 && status !== "error"}>Start Over</Button>
                  {!(exercise.kind === "line" && exercise.guided) && (
                    <Button onClick={() => void l.askHint()} disabled={status !== "turn" || l.thinking || l.hintLevel === 2}>
                      {l.thinking ? "Thinking…" : l.hintLevel === 0 ? "Hint" : "Show Move"}
                    </Button>
                  )}
                </>
              )}
            </div>
          </section>

          {lesson.exercises.length > 1 && (
            <ol aria-label="Exercises" className="mt-4 px-3">
              {lesson.exercises.map((x, i) => (
                <li key={x.title}>
                  <button
                    type="button"
                    aria-current={i === index ? "step" : undefined}
                    onClick={() => l.load(i)}
                    className={`flex h-10 w-full items-center gap-2.5 rounded-md px-2 text-left text-sm font-semibold transition-colors ${
                      i === index ? "bg-raised" : "text-ink-2 hover:bg-raised"
                    }`}
                  >
                    <span
                      className={`grid size-6 shrink-0 place-items-center rounded-full text-xs ${
                        l.solved.includes(i) ? "bg-cta text-white" : "border border-ink-3 text-ink-2"
                      }`}
                    >
                      {l.solved.includes(i) ? <Icon name="check" size={14} /> : i + 1}
                    </span>
                    {x.title}
                    {l.solved.includes(i) && <span className="sr-only">, solved</span>}
                  </button>
                </li>
              ))}
            </ol>
          )}

          <section className="mt-4 px-4 pb-4">
            <h2 className="text-sm font-bold">Key ideas</h2>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm leading-snug text-ink-2 marker:text-ink-3">
              {lesson.ideas.map((idea) => (
                <li key={idea}>{idea}</li>
              ))}
            </ul>
            {played.length > 0 && (
              <>
                <h2 className="mt-4 text-sm font-bold">Moves</h2>
                <p className="mt-1 text-sm leading-relaxed text-ink-2">
                  {played.map((m, i) => {
                    const ply = i + (blackStarts ? 1 : 0);
                    const number = ply % 2 === 0 ? `${ply / 2 + 1}. ` : i === 0 ? "1... " : "";
                    return (
                      <span key={i}>
                        {number && <span className="text-ink-3">{number}</span>}
                        {m.san}{" "}
                      </span>
                    );
                  })}
                </p>
              </>
            )}
          </section>
        </div>
      </aside>
    </main>
  );
}
