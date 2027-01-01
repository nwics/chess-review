"use client";

import { useSyncExternalStore } from "react";
import { Icon, type IconName } from "./icons";

interface Props {
  icon: IconName;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

export function HeaderButton({ icon, label, onClick, disabled }: Props) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="grid size-9 shrink-0 place-items-center rounded-md text-ink-2 transition-colors enabled:hover:bg-raised enabled:hover:text-ink disabled:opacity-30"
    >
      <Icon name={icon} />
    </button>
  );
}

// The theme lives on <html>, so it carries over between pages.
const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
};
const isLight = () => document.documentElement.dataset.theme === "light";

export function ThemeButton() {
  const light = useSyncExternalStore(subscribe, isLight, () => false);
  const next = light ? "dark" : "light";
  return (
    <HeaderButton
      icon={light ? "moon" : "sun"}
      label={`Use ${next} theme`}
      onClick={() => {
        document.documentElement.dataset.theme = next;
      }}
    />
  );
}
