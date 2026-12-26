"use client";

import { playAgain } from "../store";

/** Winds the story back and plays it once more. */
export function Again() {
  return (
    <button type="button" className="again" onClick={playAgain}>
      Play again
    </button>
  );
}
