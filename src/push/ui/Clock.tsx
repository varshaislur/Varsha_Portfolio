"use client";

import { useSyncExternalStore } from "react";
import { clock } from "../there";

const tick = (fn: () => void) => {
  const id = setInterval(fn, 5000);
  return () => clearInterval(id);
};

/** The time in Mumbai and Pune. Not in the page until it is known, so a saved copy never shows an old one. */
export function Clock() {
  const now = useSyncExternalStore(tick, () => clock.format(new Date()), () => "");
  return now ? (
    <>
      It is <strong>{now}</strong> in both.
    </>
  ) : null;
}
