import Link from "next/link";

const ITEMS = [
  { id: "review", href: "/", label: "Review" },
  { id: "learn", href: "/learn", label: "Learn" },
] as const;

export function AppNav({ current }: { current: (typeof ITEMS)[number]["id"] }) {
  return (
    <nav aria-label="Main" className="flex flex-1 items-center gap-1">
      {ITEMS.map((item) => (
        <Link
          key={item.id}
          href={item.href}
          aria-current={item.id === current ? "true" : undefined}
          className={`rounded-md px-2 py-1.5 text-base font-bold transition-colors ${
            item.id === current ? "text-ink" : "text-ink-3 hover:bg-raised hover:text-ink"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
