import type { ReactNode } from "react";
import { LABELS } from "@/lib/review/coach";
import type { Classification } from "@/lib/review/types";

const text = (value: string, size: number) => (
  <text x="12" y="12.5" fontSize={size} fontWeight="800" textAnchor="middle" dominantBaseline="central" letterSpacing="-0.5">
    {value}
  </text>
);

const GLYPHS: Record<Classification, ReactNode> = {
  brilliant: text("!!", 15),
  great: text("!", 16),
  best: <path d="M12 5.2l2 4.5 4.9.5-3.7 3.3 1.1 4.8L12 15.8l-4.3 2.5 1.1-4.8-3.7-3.3 4.9-.5z" />,
  excellent: (
    <path d="M6 11h2.4v7H6zM9.6 11.2l2.7-5.4c1.2 0 1.8.9 1.6 2l-.4 2.2h3.4c1 0 1.6.9 1.3 1.8l-1.5 5c-.2.7-.8 1.2-1.6 1.2H9.6z" />
  ),
  good: <path d="M6.5 12.4l3.7 3.8 7.4-8" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />,
  book: <path d="M5.5 7.2c2-.7 4.2-.5 5.8.6v9.6c-1.6-1-3.8-1.2-5.8-.6zM18.5 7.2c-2-.7-4.2-.5-5.8.6v9.6c1.6-1 3.8-1.2 5.8-.6z" />,
  inaccuracy: text("?!", 14),
  mistake: text("?", 16),
  miss: <path d="M7.8 7.8l8.4 8.4M16.2 7.8l-8.4 8.4" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />,
  blunder: text("??", 14),
};

export const classColor = (c: Classification) => `var(--c-${c})`;

export function ClassIcon({ type, size = 18, label }: { type: Classification; size?: number | string; label?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      style={{ width: size, height: size, color: type === "inaccuracy" ? "#3a2c00" : "#fff" }}
      className="shrink-0"
      role={label ? "img" : undefined}
      aria-label={label ? LABELS[type] : undefined}
      aria-hidden={label ? undefined : true}
    >
      <circle cx="12" cy="12" r="12" fill={classColor(type)} />
      <g fill="currentColor">{GLYPHS[type]}</g>
    </svg>
  );
}

const PATHS = {
  first: "M6 5v14M19 5l-9 7 9 7z",
  prev: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  last: "M18 5v14M5 5l9 7-9 7z",
  play: "M8 5l11 7-11 7z",
  pause: "M8 5v14M16 5v14",
  flip: "M4 9a8 8 0 0 1 14-3l2 2M20 4v4h-4M20 15a8 8 0 0 1-14 3l-2-2M4 20v-4h4",
  sound: "M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11",
  mute: "M4 9v6h4l5 4V5L8 9zM17 9.5l5 5M22 9.5l-5 5",
  arrow: "M5 19L18 6M9 6h9v9",
  threat: "M12 3v4M12 17v4M3 12h4M17 12h4M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z",
  back: "M19 12H5M11 6l-6 6 6 6",
  import: "M12 4v11M7.5 10.5L12 15l4.5-4.5M4 16v4h16v-4",
  check: "M5 12.5l4.5 4.5L19 7.5",
  close: "M6 6l12 12M18 6L6 18",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19",
  moon: "M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z",
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill={name === "play" ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
