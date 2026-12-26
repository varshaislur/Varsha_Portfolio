import type { PerspectiveCamera } from "three";

export type V3 = [number, number, number];

/** How hard things fall. */
export const G = 30;
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const lin = (a: number, b: number, x: number) => clamp((x - a) / (b - a));
export const step = (a: number, b: number, x: number) => {
  const t = lin(a, b, x);
  return t * t * (3 - 2 * t);
};

/** The same "random" numbers every time, so a scene always looks the same. */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Swing something settles with: starts at 0, rings and dies away. */
export const ring = (u: number, decay: number, speed: number) => (u <= 0 ? 0 : Math.exp(-u * decay) * Math.sin(u * speed));

type Field = number | number[];
type Key = { p: number } & Record<string, Field>;

/**
 * A smooth path through keys, for cameras. Every field is interpolated with a monotone cubic, so it never overshoots
 * a key and holds still between two equal ones. A field left out keeps its last value.
 */
export function path<K extends Key>(keys: K[]) {
  const names = Object.keys(keys[0]).filter((k) => k !== "p") as (keyof K & string)[];
  const xs = keys.map((k) => k.p);
  const n = keys.length;
  const curve = (ys: number[]) => {
    const d: number[] = [];
    const m = new Array<number>(n).fill(0);
    for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
    for (let i = 1; i < n - 1; i++) {
      if (d[i - 1] * d[i] <= 0) continue;
      const a = xs[i] - xs[i - 1], b = xs[i + 1] - xs[i], w1 = 2 * b + a, w2 = b + 2 * a;
      m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
    }
    return (x: number) => {
      if (x <= xs[0]) return ys[0];
      if (x >= xs[n - 1]) return ys[n - 1];
      let i = 0;
      while (x > xs[i + 1]) i++;
      const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
    };
  };
  const curves = names.map((name) => {
    let last: Field = keys[0][name];
    const v = keys.map((k) => (last = k[name] ?? last));
    if (Array.isArray(v[0])) {
      const parts = v[0].map((_, c) => curve(v.map((a) => (a as number[])[c])));
      return [name, (p: number) => parts.map((f) => f(p))] as const;
    }
    return [name, curve(v as number[])] as const;
  });
  return (p: number) => Object.fromEntries(curves.map(([name, f]) => [name, f(p)])) as unknown as Omit<K, "p">;
}

export function aim(camera: PerspectiveCamera, pos: { x: number; y: number; z: number }, look: { x: number; y: number; z: number }, fov: number) {
  camera.position.set(pos.x, pos.y, pos.z);
  camera.up.set(0, 1, 0);
  camera.lookAt(look.x, look.y, look.z);
  camera.fov = fov;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
