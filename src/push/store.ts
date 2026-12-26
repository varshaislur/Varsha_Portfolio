import { useSyncExternalStore } from "react";
import { stops } from "./content";
import { listen } from "./hear";

export type Theme = "light" | "dark";

interface State {
  /** Index of the stop the push has reached or is heading for. */
  stop: number;
  sound: boolean;
  /** The run is playing itself, one stop after the other. */
  watching: boolean;
}

let state: State = { stop: 0, sound: false, watching: false };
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

/** Off on every visit until somebody turns it on, and then on for as long as they stay. */
export function setSound(sound: boolean) {
  state = { ...state, sound };
  emit();
  listen(sound).catch(() => {
    // No sound on this device: the switch goes back.
    state = { ...state, sound: false };
    emit();
  });
}
export const useSound = () => useSyncExternalStore(subscribe, () => state.sound, () => false);

/** Starts the whole run playing by itself, or stops it where it is. */
export function setWatching(watching: boolean) {
  if (watching === state.watching) return;
  state = { ...state, watching };
  document.documentElement.toggleAttribute("data-watching", watching);
  emit();
}
export const isWatching = () => state.watching;
export const useWatching = () => useSyncExternalStore(subscribe, () => state.watching, () => false);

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
  setWatching(false);
  jumps.forEach((fn) => fn(stop));
  document.getElementById(stops[stop].id)?.scrollIntoView({
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : behavior,
  });
}

// ---------- which view has the canvas ----------
/** "run" for the nine stops, "facts" for the page without 3D, or the path of a project. */
export type View = "run" | "facts" | (string & {});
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

type Exit = (to: View, fade: boolean) => Promise<void> | undefined;
const exits = new Set<Exit>();
/** Told when the visitor is about to go to another page, so that the 3D can play its way out first. */
export const onLeave = (fn: Exit) => {
  exits.add(fn);
  return () => {
    exits.delete(fn);
  };
};
/** Plays the way out to another page. Nothing comes back when the 3D has none, unless it is asked to `fade` then. */
export const leaveFor = (to: View, fade: boolean) => {
  const going = [...exits].map((fn) => fn(to, fade)).filter(Boolean);
  return going.length ? Promise.all(going) : undefined;
};

const comers = new Set<() => void>();
/** Told by the 3D when a page has its first picture. */
export const arrived = () => comers.forEach((fn) => fn());
export const onArrive = (fn: () => void) => {
  comers.add(fn);
  return () => {
    comers.delete(fn);
  };
};

const replays = new Set<() => void>();
/** Told when the visitor wants to see a project's story once more. */
export const onReplay = (fn: () => void) => {
  replays.add(fn);
  return () => {
    replays.delete(fn);
  };
};
export const playAgain = () => replays.forEach((fn) => fn());
