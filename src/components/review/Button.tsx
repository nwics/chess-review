import type { ComponentProps } from "react";

export function Button({ primary, className = "", ...props }: ComponentProps<"button"> & { primary?: boolean }) {
  return (
    <button
      type="button"
      className={`h-9 rounded-md px-3 text-sm font-bold whitespace-nowrap transition-colors active:translate-y-px disabled:opacity-50 ${
        primary
          ? "bg-cta text-white shadow-[0_2px_0_var(--cta-edge)] hover:bg-cta-hover"
          : "bg-raised text-ink shadow-[0_2px_0_rgb(0_0_0/0.22)] hover:bg-hover"
      } ${className}`}
      {...props}
    />
  );
}
