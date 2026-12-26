import type { Vector3 } from "three";
import { hear, hearRoll, isHeard, type Kind } from "../hear";

/** Something that can be heard: when, what, and how hard. */
export type Hit = readonly [at: number, kind: Kind, force?: number];

/** `many` of the same sound, one every `beat`. */
export const row = (many: number, start: number, beat: number, kind: Kind = "wood", force?: number): Hit[] => Array.from({ length: many }, (_, i) => [start + i * beat, kind, force]);

/** Lets everything between two moments be heard, whichever way time runs. */
export function play(score: readonly Hit[] | undefined, was: number, now: number) {
  if (!score || !isHeard() || was === now || Math.abs(now - was) > 1.2) return; // longer than any frame: that was a cut
  const back = now < was, a = back ? now : was, b = back ? was : now;
  for (const [at, kind, force] of score) if (at > a && at <= b) hear(kind, force, back);
}

/** Listens to the ball: how fast it rolls, but not while it flies. */
export function roller() {
  let x = 0, y = 0, z = 0, down = 0;
  return (p: Vector3, dt: number, seen: boolean) => {
    if (!isHeard()) return;
    const v = Math.hypot(p.x - x, p.y - y, p.z - z) / dt, falling = (p.y - y) / dt;
    const flies = (falling - down) / dt < -18;
    x = p.x;
    y = p.y;
    z = p.z;
    down = falling;
    hearRoll(seen && !flies && v < 90 ? v : 0);
  };
}
