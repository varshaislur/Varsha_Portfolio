"use client";

import { setWatching, useWatching } from "../store";

/** Lets the whole run play by itself, from the first domino to the last ball. */
export function Watch({ className = "watch", onPick }: { className?: string; onPick?: () => void }) {
  return (
    <button
      type="button"
      className={`${className} scripted moving`}
      onClick={() => {
        onPick?.();
        setWatching(true);
      }}
    >
      Watch it run
    </button>
  );
}

/** Takes the place of the links at the top while the run plays by itself. */
export function Halt() {
  return useWatching() ? (
    <button
      type="button"
      className="halt"
      onClick={(e) => {
        const links = e.currentTarget.parentElement;
        setWatching(false);
        // This button goes away, so the keyboard is handed to the link that is there again.
        requestAnimationFrame(() => links?.querySelector<HTMLElement>(":scope > a:last-of-type")?.focus({ preventScroll: true }));
      }}
    >
      Stop
    </button>
  ) : null;
}
