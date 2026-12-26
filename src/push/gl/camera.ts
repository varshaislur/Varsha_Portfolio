import { Vector3 } from "three";
import type { Chapter } from "./chapter";
import { clamp, mix, path } from "./maths";
import type { Key, Shot } from "./shots";

/** The camera's whole journey, as a function of the clock. `opening` starts at the drawn distance, for the first shot of the site. */
export function journey(chapters: Pick<Chapter, "shots">[], tall: boolean, opening = true) {
  const at = path(chapters.flatMap((c) => c.shots) as (Key & Record<string, number | number[]>)[]);
  const pos = new Vector3(), look = new Vector3();
  /** Narrower windows stand further back, so nothing is cut off at the sides. */
  return (R: number, aspect: number) => {
    const s = at(R) as unknown as Shot, back = tall ? clamp(0.515 / aspect, 0.86, 1.3) * (1 + s.room * clamp((aspect - 0.465) / 0.135)) : clamp(1.72 / aspect, 0.94, 1.8), open = opening ? mix(1, back, clamp((R - 0.6) / 1.2)) : back;
    look.fromArray(s.look);
    pos.fromArray(s.pos).sub(look).multiplyScalar(open).add(look);
    return { pos, look, fov: s.fov, ap: s.ap };
  };
}
