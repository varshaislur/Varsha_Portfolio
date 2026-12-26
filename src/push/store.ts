import { useSyncExternalStore } from "react";
import { stops } from "./content";

export type Theme = "light" | "dark";

interface State {
  /** Index of the stop the push has reached or is heading for. */
  stop: number;
}

let state: State = { stop: 0 };
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
const emit = () => listeners.forEach((fn) => fn());

export function setStop(stop: number) {
  if (stop === state.stop) return;
  state = { ...state, stop };
  emit();
}
export const useStop = () => useSyncExternalStore(subscribe, () => state.stop, () => 0);

// The mode lives on <html> because the script in the layout sets it before React starts.
export const getTheme = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");
export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // Private windows can refuse storage. The switch still works for this visit.
  }
  emit();
}
export const useTheme = () => useSyncExternalStore(subscribe, getTheme, () => "light" as Theme);
export const onThemeChange = subscribe;

const jumps = new Set<(stop: number) => void>();
/** Told when a visitor picks a stop, so the 3D can head straight there instead of following the page past every stop between. */
export const onJump = (fn: (stop: number) => void) => {
  jumps.add(fn);
  return () => {
    jumps.delete(fn);
  };
};

const undos = new Set<() => void>();
/** Told when the visitor wants the whole run played backwards. */
export const onUndo = (fn: () => void) => {
  undos.add(fn);
  return () => {
    undos.delete(fn);
  };
};
/** Stands everything up again, from the last ball to the first domino. */
export function setItUpAgain() {
  undos.forEach((fn) => fn());
  goTo(0, "instant");
}

/** Scrolls the page to a stop. */
export function goTo(stop: number, behavior: ScrollBehavior = "smooth") {
  jumps.forEach((fn) => fn(stop));
  document.getElementById(stops[stop].id)?.scrollIntoView({
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : behavior,
  });
}

// ---------- which view has the canvas ----------
/** "run" for the nine stops, or the path of a project. */
export type View = "run" | (string & {});
let view: View | null = null;
const views = new Set<() => void>();
/** Called by a page once its words are in place. */
export function setView(next: View) {
  view = next;
  views.forEach((fn) => fn());
}
export const getView = () => view;
export const onView = (fn: () => void) => {
  views.add(fn);
  return () => {
    views.delete(fn);
  };
};

const exits = new Set<(to: View) => Promise<void>>();
/** Told when the visitor is about to go to another page, so that the 3D can play its way out first. */
export const onLeave = (fn: (to: View) => Promise<void>) => {
  exits.add(fn);
  return () => {
    exits.delete(fn);
  };
};
export const leaveFor = (to: View) => Promise.all([...exits].map((fn) => fn(to)));

const replays = new Set<() => void>();
/** Told when the visitor wants to see a project's story once more. */
export const onReplay = (fn: () => void) => {
  replays.add(fn);
  return () => {
    replays.delete(fn);
  };
};
export const playAgain = () => replays.forEach((fn) => fn());
