import type { ReactNode } from "react";
import type { Classification } from "@/lib/review/types";
import { CoachAvatar, type Mood } from "./CoachAvatar";
import { ClassIcon } from "./icons";

interface Props {
  mood: Mood;
  title: string;
  body: string;
  icon?: Classification;
  badge?: string;
  children?: ReactNode;
}

export function CoachBubble({ mood, title, body, icon, badge, children }: Props) {
  return (
    <div className="flex items-start gap-3">
      <CoachAvatar mood={mood} />
      <div className="relative min-h-[7.5rem] min-w-0 flex-1 rounded-lg bg-[#f6f4f0] px-3 py-2.5 text-[#26231f]" aria-live="polite">
        <span aria-hidden className="absolute top-5 -left-1.5 size-3 rotate-45 bg-[#f6f4f0]" />
        <div className="flex items-center gap-1.5">
          {icon && <ClassIcon type={icon} size={20} />}
          <h2 className="min-w-0 flex-1 text-[15px] leading-tight font-bold">{title}</h2>
          {badge && <span className="rounded bg-[#35322e] px-1.5 py-0.5 text-xs font-bold text-white tabular-nums">{badge}</span>}
        </div>
        <p className="mt-1 text-[13.5px] leading-snug text-[#45403a]">{body}</p>
        {children}
      </div>
    </div>
  );
}
