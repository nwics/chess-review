import type { ReviewController } from "@/hooks/useGameReview";
import { isImprovable } from "@/lib/review/coach";
import { formatScore } from "@/lib/review/score";
import type { Classification, GameReview } from "@/lib/review/types";
import { Button } from "./Button";
import { CoachAvatar, type Mood } from "./CoachAvatar";
import { ClassIcon } from "./icons";

interface Content {
  icon?: Classification;
  title: string;
  body: string;
  mood: Mood;
}

function introFor({ game, summary, moves }: GameReview) {
  const title =
    game.result === "1-0" ? `${game.white.name} won` : game.result === "0-1" ? `${game.black.name} won` : game.result === "1/2-1/2" ? "This game was a draw" : "Your game is ready";
  const errors = moves.filter((m) => ["mistake", "miss", "blunder"].includes(m.classification)).length;
  const accuracy = `White played with ${summary.w.accuracy.toFixed(1)}% accuracy and Black with ${summary.b.accuracy.toFixed(1)}%.`;
  const turning =
    errors === 0 ? "Neither side made a serious error." : errors === 1 ? "There is one key moment to look at." : `There are ${errors} key moments to look at.`;
  return { title, body: `${game.opening}. ${accuracy} ${turning}` };
}

function content(c: ReviewController): Content {
  const { review, moveReview, mode, game } = c;
  if (c.error) return { title: "Analysis stopped", body: `${c.error}. You can still replay the game.`, mood: "worried" };
  if (!review) return { title: "Looking at your game", body: "I'm checking every position. You can already step through the moves while I work.", mood: "neutral" };
  if (!moveReview) {
    return { ...(game.intro ?? introFor(review)), mood: "happy" };
  }
  if (mode.kind === "line") {
    return {
      icon: "best",
      title: `${moveReview.bestSan} was best`,
      body: "This is how the engine expects play to continue. Step through the line with the moves below or the arrow keys.",
      mood: "happy",
    };
  }
  if (mode.kind === "retry") {
    const side = moveReview.move.color === "w" ? "White" : "Black";
    const played = mode.attempt?.move?.san;
    if (mode.verdict === "best") return { icon: "best", title: `${played} is the best move`, body: `Well found. That is the engine's first choice, instead of ${moveReview.move.san} in the game.`, mood: "happy" };
    if (mode.verdict === "good") return { icon: "excellent", title: `${played} works too`, body: `That is nearly as strong as the engine's first choice, ${moveReview.bestSan}.`, mood: "happy" };
    if (mode.verdict === "checking") return { title: `Checking ${played}`, body: "Let me see how good that is.", mood: "neutral" };
    if (mode.verdict === "wrong") return { icon: "miss", title: `${played} isn't it`, body: "There is something stronger in this position. Take another look, or ask for a hint.", mood: "worried" };
    return { title: `Find a better move for ${side}`, body: `${moveReview.move.san} was played here. Click or drag a piece to try something else.`, mood: "neutral" };
  }
  const mood = isImprovable(moveReview.classification) && !["good", "excellent"].includes(moveReview.classification) ? "worried" : "happy";
  return { icon: moveReview.classification, title: moveReview.headline, body: moveReview.comment, mood };
}

export function CoachCard({ c, onImport }: { c: ReviewController; onImport?: () => void }) {
  const { mode, moveReview, review } = c;
  const { icon, title, body, mood } = content(c);
  const improvable = moveReview && moveReview.move.uci !== moveReview.bestUci && isImprovable(moveReview.classification);
  const startReview = () => {
    c.setTab("moves");
    c.seek(1);
  };

  return (
    <section aria-label="Coach" className="px-3 pt-3">
      <div className="flex items-start gap-3">
        <CoachAvatar mood={mood} />
        <div className="relative min-h-[7.5rem] min-w-0 flex-1 rounded-lg bg-[#f6f4f0] px-3 py-2.5 text-[#26231f]" aria-live="polite">
          <span aria-hidden className="absolute top-5 -left-1.5 size-3 rotate-45 bg-[#f6f4f0]" />
          <div className="flex items-center gap-1.5">
            {icon && <ClassIcon type={icon} size={20} />}
            <h2 className="min-w-0 flex-1 text-[15px] leading-tight font-bold">{title}</h2>
            {review && moveReview && (
              <span className="rounded bg-[#35322e] px-1.5 py-0.5 text-xs font-bold text-white tabular-nums">{formatScore(c.score)}</span>
            )}
          </div>
          <p className="mt-1 text-[13.5px] leading-snug text-[#45403a]">{body}</p>
          {mode.kind === "line" && (
            <div className="mt-2 flex flex-wrap gap-1">
              {c.line.map((f, i) => (
                <button
                  key={i}
                  type="button"
                  aria-current={i === mode.step ? "step" : undefined}
                  onClick={() => c.showLine(i)}
                  className={`rounded px-1.5 py-0.5 text-xs font-semibold ${i === mode.step ? "bg-[#35322e] text-white" : "bg-black/8 hover:bg-black/15"}`}
                >
                  {f.move!.san}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-2.5 flex gap-2 *:flex-1">
        {c.error ? (
          <Button primary onClick={c.retryAnalysis}>Run analysis again</Button>
        ) : !review ? (
          <Button primary disabled>Analyzing…</Button>
        ) : mode.kind === "line" ? (
          <Button primary onClick={c.exitMode}>Back to Game</Button>
        ) : mode.kind === "retry" && mode.verdict === "checking" ? (
          <Button onClick={c.exitMode}>Cancel</Button>
        ) : mode.kind === "retry" ? (
          mode.verdict === "best" || mode.verdict === "good" ? (
            <>
              <Button onClick={() => c.showLine()}>Show Line</Button>
              <Button primary onClick={c.exitMode}>Back to Game</Button>
            </>
          ) : (
            <>
              <Button onClick={() => c.showLine()}>Show Best Move</Button>
              {mode.verdict === "wrong" ? (
                <Button primary onClick={c.startRetry}>Try Again</Button>
              ) : (
                <Button onClick={c.showHint} disabled={mode.hint}>Hint</Button>
              )}
              <Button onClick={c.exitMode} className="flex-none!">Cancel</Button>
            </>
          )
        ) : !moveReview ? (
          <>
            {onImport && <Button onClick={onImport}>Import PGN</Button>}
            <Button primary onClick={startReview}>Start Review</Button>
          </>
        ) : (
          <>
            {improvable && (
              <>
                <Button onClick={() => c.showLine()}>Show Best Move</Button>
                <Button onClick={c.startRetry}>Retry Move</Button>
              </>
            )}
            <Button primary onClick={c.ply === c.last ? () => c.seek(0) : c.next}>{c.ply === c.last ? "Start Over" : "Next"}</Button>
          </>
        )}
      </div>
    </section>
  );
}
