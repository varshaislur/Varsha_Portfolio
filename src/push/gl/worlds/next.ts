import * as THREE from "three";
import { BALL } from "../ball";
import { clamp, G, mix, step } from "../maths";
import { block, box, dominoes, group, put, vec } from "../parts";
import { colour, lacquer } from "../set";
import { see } from "../shots";
import { Tape } from "../tape";
import { lettering, widthOf } from "../type";
import { cascade, drop, workshop, type Scene } from "./scene";

/**
 * The end of every project page: dominoes, each bigger than the last, lean on the slab of the next project until it
 * rocks. When the visitor goes there the ball gives it the last push, and its colour takes the floor.
 */
export function slabOf(project: { name: string; colour: string; ink: string }, tall: boolean): Scene {
  const w = workshop(), { root } = w;
  const WIDE = tall ? 11.4 : 17, HIGH = tall ? 13 : 9.4, THICK = 1.3, YAW = tall ? -0.14 : -0.24;
  const glow = { value: 0 }, paint = w.keep(lacquer(project.colour, { roughness: 0.46, clearcoat: 0.5, clearcoatRoughness: 0.2 }, { glow })), ink = w.keep(lacquer(project.ink, { roughness: 0.85, clearcoat: 0 }, { glow }));
  const stand = group(root);
  stand.rotation.y = YAW;
  // It falls away from the camera, over its back edge, so the name can still be read when it is down.
  const hinge = group(stand, 0, 0, -THICK);
  put(block(WIDE, HIGH, THICK, 0.22), paint, hinge, 0, HIGH / 2, THICK / 2);
  const words = tall && project.name.includes(" ") ? project.name.split(" ") : [project.name], size = Math.min(tall ? 2 : 2.6, (WIDE - 2) / Math.max(...words.map((x) => widthOf(x, 1))));
  words.forEach((x, i) => {
    put(lettering(x, size, { curve: 12 }), ink, hinge, -WIDE / 2 + 1, HIGH - 1.1 - size * (0.55 + i * 1.32), THICK + 0.015).castShadow = false;
  });
  w.seen.push(box(hinge, 0, HIGH / 2, THICK / 2, WIDE, HIGH, THICK, paint.color, 0, glow));

  // ---------- the dominoes, each a third bigger ----------
  const N = 7, GROW = 1.32, base = { h: 1, w: 0.52, t: 0.2 }, many = Array.from({ length: N }, (_, i) => GROW ** i);
  const gap = (k: number) => k * 0.62, spots: { p: THREE.Vector3; heading: number }[] = [];
  // From the slab back along a curve: the last one stands right in front of it.
  let p = vec(tall ? 1.8 : 3.4, 0, many[N - 1] * (0.55 + base.t / 2)), face = Math.PI / 2;
  for (let i = N - 1; i >= 0; i--) {
    spots.unshift({ p: p.clone(), heading: face });
    face += tall ? 0.1 : 0.13;
    const g = gap(many[Math.max(0, i - 1)]);
    p = p.clone().add(vec(-Math.cos(face) * g, 0, Math.sin(face) * g));
  }
  const START = 0.35, hits = [START];
  for (let i = 0; i < N; i++) hits.push(hits[i] + 0.1 * Math.sqrt(many[i]) * 1.25);
  const HIT = hits[N], END = HIT + 3.4, THROW = 0.46, PUSH = END + THROW, away = drop(HIGH, 0.9, Math.PI / 2, 0.08);
  let lands = PUSH;
  while (away(lands - PUSH) < Math.PI / 2 - 1e-3) lands += 1 / 240;
  const OVER = lands + 0.5;
  /** Rocks on its back edge: out, back with a knock, and a smaller one. */
  const rock = (u: number) => {
    let a = 0.13, T = 1.15;
    for (let k = 0; k < 5 && u > 0; k++) {
      if (u < T) return a * Math.sin((u / T) * Math.PI) ** 0.9;
      u -= T;
      a *= 0.36;
      T *= 0.66;
    }
    return 0;
  };
  const nudge = w.sway(0, HIGH * 0.6, 0, 0.5);
  const lean = (t: number) => (t < PUSH ? rock(t - HIT) + Math.max(0, -nudge.z) * 0.5 : away(t - PUSH));
  const pieces = [...many.map((k, i) => ({ h: base.h * k, t: base.t * k, s: i < N - 1 ? gap(k) + (base.t * (many[i + 1] - k)) / 2 : 0.55 * k + THICK })), { h: HIGH, t: THICK, s: 0 }];
  const angles = cascade(pieces, hits, lean);
  let now = NaN, leans = angles(0);
  const paints = (["red", "butter"] as const).map(colour);
  const small = group(stand), set = dominoes(spots.map((s, i) => ({ x: s.p.x, y: 0, z: s.p.z, heading: s.heading, colour: project.colour === "#ffd75e" ? paints[0] : paints[i % 2], size: many[i], lean: () => leans[i] })), base, small);

  // ---------- the last push ----------
  const tape = new Tape(END, BALL), from = vec(tall ? -6 : -11, 3, tall ? 22 : 20), to = vec(-WIDE * 0.2, HIGH * 0.78, BALL).applyAxisAngle(vec(0, 1, 0), YAW), q = vec(0, 0, 0);
  const v = to.clone().sub(from).divideScalar(THROW);
  v.y += (G * THROW) / 2;
  while (tape.t < PUSH) {
    const u = tape.t - END;
    q.copy(from).addScaledVector(v, u);
    q.y -= (G * u * u) / 2;
    tape.add(q, vec(0, 1, 0), 0.3);
  }
  const bounce = vec(-2.2, 7, 5.5);
  while (tape.t < OVER) {
    const u = tape.t - PUSH;
    q.copy(to).addScaledVector(bounce, u);
    q.y = Math.max(BALL, q.y - (G * u * u) / 2);
    tape.add(q, vec(0, 1, 0), 0.4);
  }

  const lampGlow = w.lamp(0, -3, paint.color, 16);
  const mid = vec(0, 0, -THICK - HIGH * 0.52).applyAxisAngle(vec(0, 1, 0), YAW);
  return {
    root, tape, END, OVER, score: [[HIT, "thud", 0.8], [PUSH, "steel"], [lands, "thud"]], lamps: w.lamps, seen: w.seen, loose: w.loose,
    landing: { x: mid.x, z: mid.z, t: lands },
    set(t) {
      if (t !== now) leans = angles((now = t));
      hinge.rotation.x = -lean(t);
      glow.value = 0.5 * step(HIT, HIT + 0.3, t) + 0.7 * clamp(1 - Math.abs(t - HIT - 0.3) / 0.6) + 0.8 * step(PUSH, PUSH + 0.1, t);
      lampGlow.value = glow.value * mix(1, 0.4, step(PUSH, lands, t));
      set.set(t);
    },
    shots: tall
      ? [see(-1, [0.6, 3.4, 2], 29, 0.32, 28, -0.1), see(HIT, [0.2, 3.4, 1], 28, 0.24, 28), see(END, [0, 3.2, 0], 28, 0.22, 28), see(PUSH, [0, 3.6, 0], 26, 0.22, 28), see(lands, [mid.x, 0.4, mid.z + 1], 20, 0.8, 28), see(OVER, [mid.x, 1, mid.z], 5, 1.35, 28)]
      : [see(-1, [4.2, 2.4, 3], 16, 0.28, 28, -0.2), see(HIT, [0.4, 3, 1], 18, 0.21, 28, -0.08), see(END, [-1.8, 2.9, 0], 19.4, 0.2, 28), see(PUSH, [-1, 3.4, 0], 18, 0.22, 28), see(lands, [mid.x, 0.4, mid.z + 1], 14, 0.75, 28), see(OVER, [mid.x, 1, mid.z], 3.4, 1.35, 28)],
    dispose: w.dispose,
  };
}
