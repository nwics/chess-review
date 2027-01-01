"use client";

import { Chess } from "chess.js";
import Link from "next/link";
import { AppNav } from "@/components/AppNav";
import { Board } from "@/components/review/Board";
import { ThemeButton } from "@/components/review/HeaderButton";
import { Icon } from "@/components/review/icons";
import { LESSONS, PHASES } from "@/data/lessons";
import { useLearned } from "@/lib/learn/progress";
import type { Lesson } from "@/lib/learn/types";
import { startFrame } from "@/lib/review/timeline";

/** Openings show where the line ends up; other lessons show their first position. */
function previewFrame(lesson: Lesson) {
  const first = lesson.exercises[0];
  const chess = new Chess(first.fen);
  if (lesson.phase === "opening" && first.kind === "line") first.moves.forEach((san) => chess.move(san));
  return startFrame(chess);
}
const PREVIEWS = new Map(LESSONS.map((l) => [l.id, previewFrame(l)]));

export function LessonCatalog() {
  const learned = useLearned();
  return (
    <div className="mx-auto max-w-5xl px-4 pb-16">
      <header className="flex h-14 items-center border-b border-line">
        <AppNav current="learn" />
        <ThemeButton />
      </header>
      <main>
        <h1 className="mt-8 text-3xl font-bold">Learn</h1>
        {PHASES.map((phase) => {
          const lessons = LESSONS.filter((l) => l.phase === phase.id);
          const count = lessons.filter((l) => learned.includes(l.id)).length;
          return (
            <section key={phase.id} id={phase.id} aria-labelledby={`${phase.id}-title`} className="scroll-mt-4 pt-8">
              <div className="flex items-baseline justify-between gap-4">
                <h2 id={`${phase.id}-title`} className="text-xl font-bold">
                  {phase.title}
                </h2>
                <p className="shrink-0 text-sm text-ink-2 tabular-nums">
                  {count} of {lessons.length} done
                </p>
              </div>
              <p className="text-ink-2">{phase.intro}</p>
              <ul className="mt-3 grid gap-x-6 sm:grid-cols-2">
                {lessons.map((lesson) => (
                  <li key={lesson.id} className="border-t border-line">
                    <Link href={`/learn/${lesson.id}`} className="-mx-2 flex items-center gap-4 rounded-md p-2 py-3 transition-colors hover:bg-surface">
                      <span aria-hidden className="block size-24 shrink-0">
                        <Board frame={PREVIEWS.get(lesson.id)!} flipped={lesson.side === "b"} arrows={[]} coordinates={false} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold">{lesson.title}</span>
                        <span className="block text-sm leading-snug text-ink-2">{lesson.summary}</span>
                        <span className="mt-1 block text-sm text-ink-3">You play {lesson.side === "w" ? "White" : "Black"}</span>
                      </span>
                      {learned.includes(lesson.id) && (
                        <span role="img" aria-label="Done" className="grid size-6 shrink-0 place-items-center rounded-full bg-cta text-white">
                          <Icon name="check" size={14} />
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </main>
    </div>
  );
}
