import * as THREE from "three";
import { BALL, type Mirrored } from "./ball";
import type { Chapter } from "./chapter";
import { clamp, mix, ring, step } from "./maths";
import { CUP, inCup, intoCup, makeCup, TABLE } from "./name";
import { block, box, group, paint, put, railway, rod, vec } from "./parts";
import { colour, lacquer } from "./set";
import { key, see } from "./shots";
import { Tape } from "./tape";
import { track } from "./track";
import { font } from "./type";
import { type Hit } from "./score";

/** Where the table ends and the rails go over the side. */
export const EDGE = 25.4;
const RIDE = 0.59; // height of the ball's middle when the rails lie on the floor
const TIP = 0.42; // seconds the first cup takes to let go

/** The ball leaves the table, loops, and runs past five letters that stand up as it goes by. `T0` is when the cup tips. */
export function buildAbout(tall: boolean, T0: number): Chapter & { goal: THREE.Vector3 } {
  const root = new THREE.Group(), seen: Mirrored[] = [], start = inCup(CUP);

  // ---------- where the letters go ----------
  const SIZE = 4.15, STRETCH = 1.62, DEEP = 1.6;
  const glyphs = [..."ABOUT"].map((c) => {
    const g = new THREE.ExtrudeGeometry(font.generateShapes(c, SIZE / 0.722), { depth: DEEP - 0.24, bevelThickness: 0.12, bevelSize: 0.1, bevelOffset: -0.1, bevelSegments: 5, curveSegments: 18 });
    g.scale(1, STRETCH, 1);
    g.computeBoundingBox();
    const b = g.boundingBox!, w = b.max.x - b.min.x;
    g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -b.max.z);
    return { g, w, h: b.max.y - b.min.y };
  });
  const STEP = vec(3.3, 0, 7.4);
  // Wide: one line. Tall: a flight of steps towards the viewer, so the letters can stay big on a narrow screen.
  const LEFT = 57;
  let x = LEFT;
  const spots = glyphs.map((q, i) => {
    if (tall) return vec(54 + i * STEP.x, 0, -14 + i * STEP.z);
    const at = vec(x + q.w / 2, 0, 0);
    x += q.w + 0.5;
    return at;
  });
  const lane = tall ? vec(-3.4, 0, 1.4) : vec(0, 0, 2.9); // from a letter's middle to the rails

  // ---------- the rails ----------
  const pts = [start, start.clone().add(vec(0.45, -0.03, 0)), start.clone().add(vec(1.15, -0.3, 0)), start.clone().add(vec(2.4, -0.55, 0)), vec(EDGE - 0.6, start.y - 0.78, start.z)];
  const from = pts[pts.length - 1], land = vec(tall ? 40 : 43, RIDE, tall ? -17 : 4.4);
  for (let i = 1; i <= 24; i++) {
    const u = i / 24, s = u * u * (3 - 2 * u);
    pts.push(vec(mix(from.x, land.x, u), mix(from.y, RIDE, s), mix(from.z, land.z, s) + (tall ? 0 : 2.6 * Math.sin(Math.PI * u) ** 2)));
  }
  let goal: THREE.Vector3;
  if (tall) {
    // Round a wide bend, then past the letters towards the viewer.
    const a = spots[0].clone().add(lane), b = spots[4].clone().add(lane), d = b.clone().sub(a).normalize();
    pts.push(vec(43.5, RIDE, -19.6), vec(46.4, RIDE, -19.4));
    for (let i = 0; i <= 8; i++) pts.push(a.clone().addScaledVector(d, -2.5).lerp(b.clone().addScaledVector(d, 1.5), i / 8).setY(RIDE));
    // Then round to the left, into the empty corner beside the last letters.
    const e = b.clone().addScaledVector(d, 1.5);
    goal = vec(e.x - 7.4, 5.2, e.z - 8.4);
    const top = goal.y + 0.62;
    for (const [x, y, z] of [[0.3, RIDE, 1.7], [-0.7, RIDE, 3.1], [-2.6, RIDE, 3.8], [-4.8, RIDE, 3.4], [-6.6, RIDE + 0.6, 1.6], [-7.4, 2.2, -0.6], [-7.4, top - 0.7, -3.6], [-7.4, top, -6], [-7.4, top, -7.4]]) pts.push(vec(e.x + x, y, e.z + z));
  } else {
    pts.push(vec(45, RIDE, 4.4));
    const LX = 47.6, LR = 2.8;
    for (let i = 0; i <= 30; i++) {
      const a = (i / 30) * Math.PI * 2;
      pts.push(vec(LX + LR * Math.sin(a), RIDE + LR * (1 - Math.cos(a)), mix(4.4, 2.9, step(0, 1, i / 30))));
    }
    for (let q = 50; q <= x; q += 4) pts.push(vec(q, RIDE, 2.9));
    goal = vec(x + 12.4, 6.1, 2.6);
    const top = goal.y + 0.62;
    for (let i = 1; i <= 16; i++) {
      const u = i / 16, s = u * u * u * (u * (6 * u - 15) + 10);
      pts.push(vec(mix(x + 0.5, goal.x - 1, u), mix(RIDE, top, s), mix(2.9, goal.z, s)));
    }
  }
  const T1 = T0 + TIP, tr = track(pts, { t0: T1, v0: 4.4, g: 28, slowest: 2.4, finish: 3.2 });
  const ground = (px: number) => (px < EDGE ? CUP.y - 1.55 : 0);
  let first = 0;
  while (tr.P[first].x < CUP.x + 1.1) first++;
  railway(tr, root, { from: first, ground, every: 4, pick: (c) => c.x < EDGE - 0.4 || c.x > EDGE + 0.5 });
  if (!tall)
    for (const s of [-1, 1]) {
      put(rod(0.12, RIDE + 2.8), paint("cream"), root, 47.6 + s * 3.5, (RIDE + 2.8) / 2, 3.65 - s * 0.38);
      put(rod(0.36, 0.1, 0.34), paint("cream"), root, 47.6 + s * 3.5, 0.05, 3.65 - s * 0.38);
    }

  const tape = new Tape(T1, BALL), p = new THREE.Vector3();
  for (let t = T1; t < tr.end; t += Tape.dt) tape.add(tr.pos(t, p));
  const CUPPED = intoCup(tape, p, tr.T[tr.n].clone().multiplyScalar(tr.v[tr.n]), goal);
  const END = tape.t, cup = makeCup(root, goal, 0);
  const LAND = tr.when((q, i) => i > first && q.y < RIDE + 0.12), landed = tr.pos(LAND);

  // ---------- letters that stand up ----------
  const white = glyphs.map(() => ({ value: 0 }));
  const mats = white.map((glow) => lacquer("cream", { roughness: 0.4 }, { glow }));
  const sides = white.map((glow) => lacquer("pink", { roughness: 0.4 }, { glow }));
  const word = glyphs.map((q, i) => {
    const o = group(root, spots[i].x, 0, spots[i].z), m = put(q.g, [mats[i], sides[i]], o), near = spots[i].clone().add(lane);
    const t = tr.when((c, k) => k > first && c.y < 1.2 && (tall ? c.z > near.z - 1.5 && c.x > 46 : c.x > near.x - 1.2 && c.x > 51));
    // A little arm over the rails: the ball knocks it down, and the letter comes up.
    const flag = group(root, near.x - (tall ? 0 : 0.7), 0.02, near.z - (tall ? 0.7 : 0.95));
    if (tall) flag.rotation.y = -Math.atan2(STEP.z, STEP.x);
    const arm = group(flag, 0, 0, 0);
    put(block(0.14, 0.9, 0.14, 0.05), mats[i], arm, 0, 0.45, tall ? -0.95 : 0);
    put(block(0.18, 0.42, 0.62, 0.07), mats[i], arm, 0, 0.74, tall ? -0.65 : 0.3);
    seen.push(box(m, 0, q.h / 2, -DEEP / 2, q.w * 0.9, q.h, DEEP, colour("cream"), 0, white[i]));
    return { o, m, arm, t, z: spots[i].z };
  });
  seen.push(box(cup.bowl, 0, -0.45, 0, 1.5, 0.8, 1.5, colour("red")));

  function set(R: number) {
    word.forEach((a, i) => {
      // Lies on its back, swings up, rocks on its front and back edges, settles.
      const u = R - a.t - 0.05, D = 0.4;
      let ang = -Math.PI / 2, y = 0;
      if (u >= D) {
        const w = u - D;
        ang = 0.17 * ring(w, 5.2, 13);
        y = w < 0.24 ? 0.55 * Math.sin((w / 0.24) * Math.PI) : 0;
      } else if (u > 0) {
        const k = u / D;
        ang *= 1 - k * k * (1.9 - 0.9 * k);
      }
      a.m.position.z = ang > 0 ? 0 : DEEP;
      a.o.position.z = a.z + (ang > 0 ? DEEP / 2 : -DEEP / 2);
      a.o.rotation.x = ang;
      a.o.position.y = y;
      const f = R - a.t, w = clamp(f / 0.2), e = f - 0.2;
      a.arm.rotation.z = f > 0 ? -(1.42 * w * (1.6 - 0.6 * w) - (e > 0 ? 0.3 * Math.exp(-e * 9) * Math.abs(Math.sin(e * 16)) : 0)) : 0;
      white[i].value = u <= D ? 0 : 0.95 * (1 - Math.exp(-(u - D) * 16)) * (1 + 0.8 * Math.exp(-(u - D) * 5));
    });
    cup.rock(R - CUPPED);
  }

  // ---------- the camera ----------
  const FIRST = word[0].t, LAST = word[4].t, T = TABLE, m = spots[2], left = LEFT, right = goal.x + 1.4;
  // Far enough back to see the whole word and the cup.
  const mid = (left + right) / 2, far = ((right - left) / 2 / (Math.tan((33 * Math.PI) / 360) * 1.72)) * 1.07;
  const shots = tall
    ? [
        see(T0 + 0.6, [18.6, T, 0], 28, 0.18, 37, -0.09),
        see(LAND, [41, 1, -14], 30, 0.3, 38, -0.06),
        see(FIRST, [54.6, 0, -9], 26, 0.46, 34, -0.06),
        see((FIRST + LAST) / 2 + 0.2, [m.x - 1, -1, m.z - 2], 38, 0.6, 28, -0.03),
        see(LAST + 0.4, [m.x - 0.4, -3.1, m.z + 4.9], 48, 0.665, 24),
        see(END, [m.x - 0.4, -3.1, m.z + 4.9], 48.5, 0.675, 24),
      ]
    : [
        key(T0 + 0.5, [10, T + 6, 34], [14, T + 1.9, 0], 34),
        key((T0 + LAND) / 2 + 0.2, [27, T + 2.5, 32], [28.5, T - 2.4, 0], 36),
        key(LAND, [39, 9.5, 31], [41, 4.6, 0], 36),
        key((LAND + FIRST) / 2, [49, 6.4, 28], [51, 3.6, 0], 36),
        key(FIRST, [57, 5, 28], [61, 3.2, 0], 36),
        key(LAST, [mid + 1, 5.6, far * 0.86], [mid + 1, 2.4, 0], 34),
        key(CUPPED, [mid - 1, 7.2, far * 0.98], [mid, 1.6, 0], 33),
        key(END, [mid - 3, 7.6, far], [mid, 1.5, 0], 33),
      ];

  return {
    root, set, tape, seen, goal, landed, shots,
    score: [[LAND, "thud"], ...word.flatMap((a): Hit[] => [[a.t, "note"], [a.t + 0.45, "thud", 0.25]]), [CUPPED, "cup"]],
    tipping: (R) => 1.62 * step(T0, T0 + TIP * 1.15, R),
    tip: cup.tip,
    events: { START: T0, LAND, SHOW: tall ? LAST + 0.1 : FIRST + 0.35, CLEAR: T0 + 4, FIRST, LAST, CUPPED, END },
    lamps: word.map((a, i) => ({ x: spots[i].x, y: 0, z: a.z, colour: colour("cream"), glow: white[i] })),
    dispose() {
      root.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
      [...mats, ...sides].forEach((m) => m.dispose());
    },
  };
}
