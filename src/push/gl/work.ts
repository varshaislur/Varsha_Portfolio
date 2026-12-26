import * as THREE from "three";
import { work } from "../content";
import { BALL, type Mirrored } from "./ball";
import type { Chapter } from "./chapter";
import { clamp, mix } from "./maths";
import { G, inCup, intoCup, makeCup } from "./name";
import { block, box, group, put, vec } from "./parts";
import { lacquer } from "./set";
import { see } from "./shots";
import { Tape } from "./tape";
import type { Tools } from "./tools";
import { topple } from "./topple";
import { lettering, widthOf } from "./type";
import { row, type Hit } from "./score";

/** One slab for the title and one for each project. They fall towards the camera, and the ball comes hopping down over them. */
export function buildWork(tall: boolean, before: Chapter): Chapter & { goal: THREE.Vector3; dir: 1 | -1 } {
  const from = before as Tools, dir = from.dir, T0 = from.events.END;
  const root = new THREE.Group(), seen: Mirrored[] = [], own: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (own.push(x), x);

  // ---------- the serve ----------
  const tape = new Tape(T0, BALL), hit = from.serve(tape), start = hit.p.clone();
  const H = tall ? 9.6 : 8.4, THICK = 0.55, GAP = tall ? 2.85 : 2.3, WIDE = tall ? 17.6 : 24, AWAY = 19.5, ROW = start.z + 3.6;
  /** `f` is how far along the run, `r` how far to the right on the screen once the camera has turned round. */
  const W = (f: number, y: number, r = 0) => vec(start.x + dir * f, y, ROW - dir * r);
  const arc = (a: THREE.Vector3, b: THREE.Vector3, T: number) => {
    const v = b.clone().sub(a).divideScalar(T);
    v.y += (G * T) / 2;
    return v;
  };
  const p = vec(0, 0, 0);
  /** Records the ball thrown from a to b, arriving at time `end`. It can stop short, at `until`. */
  const fly = (a: THREE.Vector3, b: THREE.Vector3, begin: number, end: number, until = end) => {
    const v = arc(a, b, end - begin);
    while (tape.t < until) {
      const u = tape.t - begin;
      p.copy(a).addScaledVector(v, u);
      p.y -= (G * u * u) / 2;
      tape.add(p, vec(0, 1, 0), 0.25);
    }
  };
  const LAND = hit.t + 1.28, edge = W(AWAY - THICK, H).add(vec(-dir * 0.45 * BALL, 0.89 * BALL, 0));
  fly(start, edge, hit.t, LAND);

  // ---------- the slabs ----------
  const many = work.length + 1, last = many - 1, BEAT = 0.125; // seconds for the push to cross from one slab to the next
  const { phi } = topple({ h: H, t: THICK, s: GAP, rows: many });
  const over = (psi: number) => psi + Math.asin((GAP * Math.cos(psi) - THICK) / H);
  const lean = (i: number, R: number) => phi(last - i, (R - LAND) / BEAT - i);
  const margin = tall ? 0.7 : 0.95, strip = GAP * 0.97, size = (WIDE - margin * 2) / Math.max(...work.map((w) => widthOf(w.name, 1))); // the longest name just fits
  // The lettering is on the back, upside down while a slab stands, so that it reads from the front once it has fallen.
  const flat = new THREE.Matrix4().makeBasis(vec(0, 0, -1), vec(0, -1, 0), vec(-1, 0, 0));
  const slabs = Array.from({ length: many }, (_, i) => {
    const w = i ? work[i - 1] : null, glow = { value: 0 }, at = W(AWAY + i * GAP, 0);
    const hinge = group(root, at.x, 0, at.z);
    if (dir < 0) hinge.rotation.y = Math.PI;
    const tip = group(hinge), paint = keep(lacquer(w ? w.colour : "cream", { roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.3 }, { glow })), ink = keep(lacquer(w ? w.ink : "red", { roughness: 0.85, clearcoat: 0 }, { glow }));
    const m = put(block(THICK, H, WIDE, 0.13), paint, tip, -THICK / 2, H / 2, 0);
    const text = w ? lettering(w.name, size, { curve: 8 }) : lettering("Work", (WIDE - margin * 2) / widthOf("Work", 1), { curve: 14 });
    const word = put(text.applyMatrix4(flat), ink, tip, -THICK - 0.012, w ? H - strip / 2 - 0.02 : H * 0.52, WIDE / 2 - margin);
    word.castShadow = false;
    seen.push(box(tip, -THICK / 2, H / 2, 0, THICK, H, WIDE, paint.color, 0, glow));
    return { tip, m, glow, word, colour: paint.color };
  });

  // ---------- the ball hops down them ----------
  const hops = [LAND];
  for (let i = 1, t = LAND + 1.2; i < many; i++) {
    hops.push(t);
    t += 0.46 * Math.pow(0.965, i);
  }
  /** Where the ball sits on slab i at time R, `r` to the right. */
  const on = (i: number, R: number, r: number) => {
    const a = lean(i, R), up = H - strip / 2, out = THICK + BALL;
    return W(AWAY + i * GAP + up * Math.sin(a) - out * Math.cos(a), up * Math.cos(a) + out * Math.sin(a), r);
  };
  const side = (i: number) => (tall ? 1.1 : 1.9) * Math.sin(i * 1.7);
  for (let i = 1; i < many; i++) fly(i === 1 ? edge : on(i - 1, hops[i - 1], side(i - 1)), on(i, hops[i], side(i)), hops[i - 1], hops[i]);
  const goal = W(AWAY + last * GAP + H + 2.4, 2.9, tall ? 5 : side(last) * 0.5), off = on(last, hops[last], side(last));
  // The cup stands higher than the last slab, so the ball goes up and over before it drops in.
  const OVER = 0.78, toss = arc(off, inCup(goal), OVER), near = hops[last] + OVER - 0.2;
  fly(off, inCup(goal), hops[last], hops[last] + OVER, near);
  toss.y -= G * (tape.t - Tape.dt - hops[last]);
  const CUPPED = intoCup(tape, p.clone(), toss, goal), END = tape.t;
  const cup = makeCup(root, goal, 0);

  // ---------- at any moment ----------
  const lift = new Float32Array(many), leans = new Float32Array(many), opened = { i: 0, u: 0 };
  function set(R: number) {
    let raised = false;
    for (let i = last; i >= 0; i--) {
      // A slab that is lifted takes the ones leaning on it along.
      leans[i] = raised ? over(leans[i + 1]) : lean(i, R);
      // Each one springs up a little when the ball hops off it, like a piano key.
      const u = R - hops[i], up = lift[i] + (i && u > 0 && u < 0.5 ? 0.075 * Math.sin(u * Math.PI * 2) * Math.exp(-u * 3) : 0);
      if (up > 1e-4) {
        leans[i] -= up;
        raised = true;
      }
      // Opened like a crate of records: the ones on top of it stand back up.
      if (opened.u > 0 && i < opened.i) {
        leans[i] = Math.min(leans[i], lean(i, R) * (1 - clamp(opened.u * 1.9 - 0.07 * i) ** 2 * 1.04));
        raised = true;
      }
    }
    slabs.forEach((s, i) => {
      s.tip.rotation.z = -leans[i];
      const u = R - hops[i];
      s.glow.value = (u <= 0 ? 0 : (1 - Math.exp(-u * 16)) * (0.9 + 0.9 * Math.exp(-u * 4))) + lift[i] * 2.4;
      const pop = i && u > 0 ? 1 + 0.16 * Math.exp(-u * 7) * (1 - Math.exp(-u * 40)) : 1;
      s.word.scale.set(1, pop, 1);
    });
    cup.rock(R - CUPPED);
  }

  // ---------- the camera ----------
  // It leaves the cradle as the ball is served, swings round the row, and looks back at it from the front and above.
  const X = (f: number) => start.x + dir * f, cz = start.z, far = AWAY + last * GAP + H + 2.4;
  const at = (t: number, f: number, y: number, r: number, height: number, pitch: number, fov: number, yaw: number, room = 0) =>
    see(t, [X(f), y, ROW - dir * r], height, pitch, fov, dir * yaw, 0, room);
  const { BACK, OUT2, STRIKE } = from.events;
  const shots = tall
    ? [
        see(BACK, [X(-9), 0.5, cz], 50, 0.16, 36, dir * 0.34),
        see(OUT2 - 0.35, [X(-1), 4, cz], 44, 0.16, 36, dir * 0.4),
        at(STRIKE + 0.3, 7, 7, 0, 44, 0.24, 36, 0.72),
        at(LAND, AWAY + 2, 5, 0, 44, 0.5, 36, 1.14),
        at(LAND + 1, AWAY + 9, 1, 0, 45, 0.86, 34, 1.48),
        ...[hops[last], END].map((t, i) => at(t, mix(AWAY, far, 0.66), 0, 0, 40 + i * 0.4, 1.06, 32, Math.PI / 2, 0.42)),
      ]
    : [
        see(BACK + 0.3, [X(-12), 4.8, cz], 25, 0.1, 30, dir * 0.05),
        see(OUT2 - 0.3, [X(-3), 5.6, cz], 22, 0.12, 32, dir * 0.3),
        at(STRIKE + 0.3, 6, 8, 0, 27, 0.2, 34, 0.66),
        at(LAND, AWAY, 6, 0, 28, 0.42, 34, 1.08),
        at(LAND + 1, AWAY + 9, 3, 4, 28, 0.78, 32, 1.44),
        ...[hops[last], END].map((t, i) => at(t, (AWAY + far) / 2 + 1.2, 0.6, 10.6, 30.3 + i * 0.3, 1.05, 30, Math.PI / 2)),
      ];

  const rest = (i: number) => on(i, END, WIDE / 2 + 0.9);
  return {
    root, set, tape, seen, shots, goal, dir, landed: W(AWAY, 0), tip: cup.tip,
    // The serve belongs to the stop before, but it is over by then.
    score: [[LAND, "steel", 0.6], ...row(many, LAND, BEAT, "wood"), ...hops.slice(1).map((t): Hit => [t, "note"]), [CUPPED, "cup"]],
    events: { START: T0, LAND, SHOW: hops[last] + 0.1, CLEAR: LAND + 1.1, FLAT: LAND + (last + 6) * BEAT, CUPPED, END },
    lamps: slabs.map((s, i) => ({ ...lampAt(W(AWAY + i * GAP + H * 0.8, 0, (i % 2 ? 1 : -1) * (WIDE / 2 + 1))), colour: s.colour, glow: s.glow })),
    under: {
      points: work.map((_, i) => rest(i + 1)),
      fits: (q, w) => !tall && q[0].x + 280 < w && Math.min(...q.slice(1).map((a, i) => a.y - q[i].y)) > 45,
    },
    dive: {
      open(i, u) {
        opened.i = i + 1;
        opened.u = u;
      },
      into(i) {
        // On to the blank part of the slab that the others were lying on.
        const k = i + 1, a = lean(k, END), at = W(AWAY + k * GAP + Math.sin(a) * H * 0.36, Math.cos(a) * H * 0.36 + THICK, 0);
        return { look: at, pos: at.clone().add(vec(dir * 2.1, 7, 0)), fov: 30 };
      },
    },
    touch: {
      things: slabs.slice(1).map((s) => s.m),
      hover(i, dt) {
        let moving = false;
        for (let k = 1; k < many; k++) {
          const to = k === i + 1 ? 0.15 : 0, d = to - lift[k];
          if (Math.abs(d) < 1e-4) lift[k] = to;
          else {
            lift[k] += d * (1 - Math.exp(-dt * 13));
            moving = true;
          }
        }
        return moving;
      },
    },
    dispose() {
      root.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
      own.forEach((x) => x.dispose());
    },
  };
}
const lampAt = (p: THREE.Vector3) => ({ x: p.x, y: 0, z: p.z });
