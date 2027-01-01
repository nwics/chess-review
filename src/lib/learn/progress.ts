import { useSyncExternalStore } from "react";

const KEY = "bestway:learned";
const EMPTY = "[]";
const listeners = new Set<() => void>();
// Used when storage is blocked, so progress still shows during the visit.
let memory: string | null = null;

const read = () => {
  try {
    return localStorage.getItem(KEY) ?? memory ?? EMPTY;
  } catch {
    return memory ?? EMPTY;
  }
};

const parse = (raw: string): string[] => {
  try {
    const ids = JSON.parse(raw);
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
};

export function markLearned(id: string) {
  const ids = parse(read());
  if (ids.includes(id)) return;
  memory = JSON.stringify([...ids, id]);
  try {
    localStorage.setItem(KEY, memory);
  } catch {}
  listeners.forEach((l) => l());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
};

/** Ids of finished lessons, kept in this browser. */
export function useLearned(): string[] {
  return parse(useSyncExternalStore(subscribe, read, () => EMPTY));
}
