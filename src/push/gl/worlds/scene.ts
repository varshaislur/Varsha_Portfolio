import * as THREE from "three";
import type { Mirrored } from "../ball";
import type { Lamp } from "../chapter";
import { clamp, G } from "../maths";
import { group, paint, put, type Domino } from "../parts";
import { colour, lacquer, type Colour } from "../set";
import type { Hit } from "../score";
import type { Key } from "../shots";
import type { Tape } from "../tape";
import { lettering, smallFont, widthOf } from "../type";

/** A piece that sways when the pointer comes near. The scene adds `x` and `z` to its lean. */
export interface Loose {
  at: THREE.Vector3;
  x: number;
  z: number;
  /** How easily it moves. 1 is ordinary. */
  give?: number;
}

/** One small play on a project page. Everything in it is worked out from `t`, the seconds since it began. */
export interface Scene {
  root: THREE.Group;
  set(t: number): void;
  /** When everything has come to rest. */
  END: number;
  shots: Key[];
  /** The path of the steel ball, for scenes that have one. */
  tape?: Tape;
  lamps: Lamp[];
  seen?: Mirrored[];
  loose?: Loose[];
  /** Where and when another colour lands on the floor. */
  landing?: { x: number; z: number; t: number };
  /** What can be heard, and when. The dominoes speak for themselves. */
  score?: Hit[];
  /** For the next project's slab: when it has fallen, and its colour fills the picture. */
  OVER?: number;
  dispose(): void;
}

/** What a project brings: its story, and a closer look at one piece of it. */
export interface World {
  story(tall: boolean): Scene;
  closer(tall: boolean): Scene;
}

/** Things a scene has to clean up after itself, and its sway. */
export function workshop() {
  const root = new THREE.Group(), own: { dispose(): void }[] = [], loose: Loose[] = [], lamps: Lamp[] = [], seen: Mirrored[] = [];
  return {
    root, loose, lamps, seen,
    keep: <T extends { dispose(): void }>(x: T) => (own.push(x), x),
    /** Lets a piece sway. Read `x` and `z` of what comes back when placing it. */
    sway(x: number, y: number, z: number, give = 1) {
      const l: Loose = { at: new THREE.Vector3(x, y, z), x: 0, z: 0, give };
      loose.push(l);
      return l;
    },
    /** A light on the dark floor under something that shines. */
    lamp(x: number, z: number, colour: THREE.Color, reach?: number) {
      const glow = { value: 0 };
      lamps.push({ x, y: 0, z, colour, glow, reach });
      return glow;
    },
    dispose() {
      root.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
      own.forEach((x) => x.dispose());
    },
  };
}

export type Shop = ReturnType<typeof workshop>;

// ---------- things falling into each other ----------
/** One piece of a row: its height, its thickness, and how far it is to the next. */
export interface Piece {
  h: number;
  t: number;
  s: number;
}
/**
 * A row of different pieces, each falling on to the next. `last` says how far the final piece leans, and all the
 * others follow from touching the one in front, so none passes through another. Returns every lean at a moment.
 */
export function cascade(row: Piece[], hits: number[], last: (t: number) => number) {
  const n = row.length, leans = new Float32Array(n);
  const behind = (i: number, psi: number) => psi + Math.asin(clamp((row[i].s * Math.cos(psi) - row[i + 1].t) / row[i].h, -1, 1));
  const touch = row.map((_, i) => (i < n - 1 ? behind(i, 0) : 0)), ease = row.map((_, i) => (i < n - 1 ? 2 / (1 + (behind(i, 1e-4) - touch[i]) / 1e-4) : 1));
  return (t: number) => {
    leans[n - 1] = last(t);
    for (let i = n - 2; i >= 0; i--) {
      if (t <= hits[i]) leans[i] = 0;
      else if (t < hits[i + 1]) {
        const u = (t - hits[i]) / (hits[i + 1] - hits[i]), a = clamp(ease[i], 0.2, 1.8);
        leans[i] = touch[i] * (a * u + (1 - a) * u * u);
      } else leans[i] = behind(i, leans[i + 1]);
    }
    return leans;
  };
}

/**
 * The push arriving: a row of dominoes along a line on the floor. The last one ends up leaning as `last` says, or
 * falls flat. `at` is when each one is hit.
 */
export function row(points: THREE.Vector3[], o: { h: number; t: number; gap: number; beat: number; start: number; colours?: Colour[]; last?: (t: number) => number }) {
  const { h, t, beat, start, colours = ["red"] } = o;
  const curve = new THREE.CatmullRomCurve3(points, false, "centripetal"), length = curve.getLength(), n = Math.max(2, Math.round(length / o.gap) + 1), s = length / (n - 1);
  const hits = Array.from({ length: n }, (_, i) => start + i * beat), piece = { h, t, s };
  const touching = Math.asin((s - t) / h), flat = drop(h, touching / beat);
  const lean = cascade(Array(n).fill(piece), hits, o.last ?? ((x) => flat(x - hits[n - 1])));
  let when = NaN, leans = new Float32Array(n);
  const list: Domino[] = hits.map((_, i) => {
    const p = curve.getPointAt(i / (n - 1)), d = curve.getTangentAt(i / (n - 1));
    return {
      x: p.x, y: p.y, z: p.z, heading: Math.atan2(-d.z, d.x), colour: colour(colours[i % colours.length]),
      lean: (x) => {
        if (x !== when) leans = lean((when = x));
        return leans[i];
      },
    };
  });
  return { list, hits, end: hits[n - 1] + beat, size: { h, w: h * 0.5, t } };
}

/** The lean of something with nothing to lean on, `u` seconds after it was hit. */
export function drop(h: number, speed: number, flat = Math.PI / 2, bounce = 0.2) {
  const dt = 1 / 480, table: number[] = [];
  let a = 0, v = speed;
  for (let i = 0; i < 480 * 3; i++) {
    table.push(a);
    v += (45 / h) * Math.sin(Math.max(a, 0.03)) * dt;
    a += v * dt;
    if (a > flat) {
      a = flat;
      v = v > 0.6 ? -v * bounce : 0;
    }
  }
  return (u: number) => (u <= 0 ? 0 : table[Math.min(table.length - 1, Math.round(u / dt))]);
}

/** Moves worked out step by step, once: `next` gets the state and the length of a step, and returns what to remember. */
export function recorded(seconds: number, next: (dt: number, u: number) => number) {
  const dt = 1 / 240, v: number[] = [];
  for (let i = 0; i <= seconds * 240; i++) v.push(next(dt, i * dt));
  return (u: number) => v[clamp(Math.round(u / dt), 0, v.length - 1)];
}
/** Something hinged along its top edge, let go at `from`, swinging until it hangs still. */
export function swing(length: number, from: number, drag = 2.2) {
  let a = from, v = 0;
  return recorded(5, (dt) => {
    v += (-(33 / length) * Math.sin(a) - drag * v) * dt;
    a += v * dt;
    return a;
  });
}
/** Springs up from lying on its back: `-1` is flat, `0` upright, a little past it and back. */
export const getUp = (u: number, time = 0.42) => {
  if (u <= 0) return -1;
  const k = u / time;
  return k < 1 ? k * k * (1.9 - 0.9 * k) - 1 : 0.1 * Math.exp(-(u - time) * 5) * Math.sin((u - time) * 13);
};
/** Things on wheels that slow down as they go: how far along, from 0 to 1, `k` of the way in time. */
export const coast = (k: number, brake = 0.6) => {
  const x = clamp(k);
  return x + brake * x * (1 - x);
};

/** Cream that stays bright in the dark, for lettering and small signs. */
export const chalk = lacquer("cream", { roughness: 0.85, clearcoat: 0 }, { glow: { value: 0.62 } });

/** Words painted on something. They throw no shadow of their own. */
export function print(text: string, size: number, parent: THREE.Object3D, x: number, y: number, z: number, o: { ink?: Colour | THREE.Material; small?: boolean; align?: "left" | "middle" | "right" } = {}) {
  const { ink = "ink", small, align } = o, mat = ink instanceof THREE.Material ? ink : ink === "cream" ? chalk : paint(ink, { roughness: 0.85, clearcoat: 0 });
  const m = put(lettering(text, size, { align, curve: size > 1.4 ? 11 : 7, ...(small && { face: smallFont }) }), mat, parent, x, y, z);
  m.castShadow = false;
  return m;
}

/** The largest size, up to `most`, at which some words are no wider than `wide`. */
export const fit = (text: string, wide: number, most: number, small = false) => Math.min(most, wide / widthOf(text, 1, small ? { face: smallFont } : {}));

const each = lacquer("cream", { color: "#fff", roughness: 0.4, clearcoatRoughness: 0.06 }, { glow: "each", key: "domino" });
/** Many copies of one shape, each with its own colour, place and glow. Set them all, then call `done`. */
export function many(geo: THREE.BufferGeometry, colours: THREE.Color[], parent: THREE.Object3D) {
  const lit = new THREE.InstancedBufferAttribute(new Float32Array(colours.length), 1), mesh = new THREE.InstancedMesh(geo, each, colours.length);
  geo.setAttribute("aGlow", lit);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  colours.forEach((c, i) => mesh.setColorAt(i, c));
  parent.add(mesh);
  return {
    mesh,
    set(i: number, m: THREE.Matrix4, glow = 0) {
      mesh.setMatrixAt(i, m);
      lit.array[i] = glow;
    },
    done() {
      mesh.instanceMatrix.needsUpdate = true;
      lit.needsUpdate = true;
    },
  };
}

/** Somebody: a head and a body, standing on the floor. */
export function person(w: Shop, parent: THREE.Object3D, c: Colour, size = 1) {
  const g = group(parent), glow = { value: 0.25 }, m = w.keep(lacquer(c, { roughness: 0.45, clearcoat: 0.6 }, { glow }));
  put(new THREE.CapsuleGeometry(0.62 * size, 0.75 * size, 8, 28), m, g, 0, 0.98 * size, 0);
  put(new THREE.SphereGeometry(0.52 * size, 28, 20), m, g, 0, 2.45 * size, 0);
  return { g, glow };
}
/** A heart lying in the plane it is drawn in, about one unit wide. */
export function heart(size: number) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5 * size);
  s.bezierCurveTo(-0.75 * size, 0.02 * size, -0.55 * size, 0.55 * size, -0.25 * size, 0.5 * size);
  s.bezierCurveTo(-0.08 * size, 0.47 * size, 0, 0.36 * size, 0, 0.24 * size);
  s.bezierCurveTo(0, 0.36 * size, 0.08 * size, 0.47 * size, 0.25 * size, 0.5 * size);
  s.bezierCurveTo(0.55 * size, 0.55 * size, 0.75 * size, 0.02 * size, 0, -0.5 * size);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.2 * size, bevelThickness: 0.09 * size, bevelSize: 0.07 * size, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, -0.1 * size);
  g.deleteAttribute("uv");
  return g;
}

/** Words lying on the floor, to be read from the front. */
export function lying(text: string, size: number, parent: THREE.Object3D, x: number, y: number, z: number, o: Parameters<typeof print>[6] = {}) {
  const m = print(text, size, parent, x, y, z, o);
  m.rotation.x = -Math.PI / 2;
  return m;
}
/** Overshoots a little and settles, from 0 to 1. */
export const pop = (k: number, over = 1.4) => {
  const x = clamp(k) - 1;
  return 1 + (over + 1) * x * x * x + over * x * x;
};

/** Something let go `high` above where it will stand: how high it still is, with two small bounces, and when it first lands. */
export function plunge(high: number, bounce = 0.28) {
  const lands = Math.sqrt((2 * high) / G), v = G * lands * bounce, w = v * bounce;
  return {
    lands,
    at(u: number) {
      if (u <= 0) return high;
      if (u < lands) return high - (G * u * u) / 2;
      let k = u - lands;
      if (k < (2 * v) / G) return v * k - (G * k * k) / 2;
      k -= (2 * v) / G;
      return k < (2 * w) / G ? w * k - (G * k * k) / 2 : 0;
    },
  };
}
