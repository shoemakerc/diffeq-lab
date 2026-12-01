import { useSyncExternalStore } from "react";

/** Which self-check questions have been answered correctly, by chapter slug. */
type Progress = Record<string, number[]>;

const KEY = "diffeq-lab:progress";
const listeners = new Set<() => void>();

function load(): Progress {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

let state: Progress = load();

function commit(next: Progress) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Private browsing: progress lasts for this visit only.
  }
  listeners.forEach((fn) => fn());
}

export function markSolved(slug: string, question: number) {
  const have = state[slug] ?? [];
  if (!have.includes(question)) commit({ ...state, [slug]: [...have, question] });
}

/** Forgets one chapter's answers, so its questions can be tried again. */
export function clearChapter(slug: string) {
  const { [slug]: _, ...rest } = state;
  commit(rest);
}

export function useProgress(): Progress {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => state,
  );
}
