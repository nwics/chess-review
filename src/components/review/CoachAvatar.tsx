export type Mood = "happy" | "neutral" | "worried";

/** Original owl mascot. */
export function CoachAvatar({ mood }: { mood: Mood }) {
  const brow = { happy: "M17 21q6-5 12-1M47 21q-6-5-12-1", neutral: "M17 21h12M47 21H35", worried: "M17 23l12-4M47 23l-12-4" }[mood];
  return (
    <svg viewBox="0 0 64 64" className="size-16 shrink-0 rounded-lg bg-[#4c6f8a]" aria-hidden>
      <path d="M12 64V30L10 10l12 7h20l12-7-2 20v34z" fill="#8a5a3b" />
      <path d="M20 64V46q12-9 24 0v18z" fill="#e9cfa9" />
      <path d="M25 52l3 3 4-3 4 3 3-3M25 59l3 3 4-3 4 3 3-3" stroke="#8a5a3b" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="23" cy="30" r="9.5" fill="#fff" />
      <circle cx="41" cy="30" r="9.5" fill="#fff" />
      <circle cx="24.5" cy="30.5" r="4.5" fill="#26231f" />
      <circle cx="39.5" cy="30.5" r="4.5" fill="#26231f" />
      <circle cx="26" cy="29" r="1.5" fill="#fff" />
      <circle cx="41" cy="29" r="1.5" fill="#fff" />
      <path d="M28 37h8l-4 7z" fill="#f0a32f" />
      <path d={brow} stroke="#5c3922" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}
