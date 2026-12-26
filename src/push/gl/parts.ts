import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries, mergeVertices, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import type { Mirrored } from "./ball";
import { clamp, G } from "./maths";
import { lacquer, steel, type Colour, type Finish } from "./set";
import { hear } from "../hear";

export const vec = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function put<M extends THREE.Material | THREE.Material[]>(geo: THREE.BufferGeometry, mat: M, parent: THREE.Object3D, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
export const block = (w: number, h: number, d: number, r = Math.min(w, h, d) * 0.18) => new RoundedBoxGeometry(w, h, d, 5, r);
export const rod = (r: number, length: number, top = r) => new THREE.CylinderGeometry(top, r, length, Math.max(12, Math.round(r * 60)));
export const group = (parent: THREE.Object3D, x = 0, y = 0, z = 0) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};
/** A chrome bar between two points. */
export function bar(a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material, parent: THREE.Object3D) {
  const m = put(rod(r, a.distanceTo(b)), mat, parent);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(vec(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}

/** Joins the still parts of a thing into one mesh for each material, so it costs a few draws instead of dozens. Parts marked `apart` stay as they are. */
export function fuse<T extends THREE.Object3D>(g: T) {
  g.updateMatrixWorld(true);
  const home = g.matrixWorld.clone().invert(), bins = new Map<string, { mat: THREE.Material; cast: boolean; all: THREE.BufferGeometry[] }>(), gone: THREE.Mesh[] = [];
  const gather = (o: THREE.Object3D) => {
    for (const c of o.children) {
      if (c.userData.apart) continue;
      if (c instanceof THREE.Mesh && !(c instanceof THREE.InstancedMesh)) {
        const mat = c.material as THREE.Material, id = mat.uuid + c.castShadow, geo = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
        for (const name of Object.keys(geo.attributes)) if (name !== "position" && name !== "normal") geo.deleteAttribute(name);
        geo.applyMatrix4(c.matrixWorld.clone().premultiply(home));
        if (!bins.has(id)) bins.set(id, { mat, cast: c.castShadow, all: [] });
        bins.get(id)!.all.push(geo);
        gone.push(c);
      }
      gather(c);
    }
  };
  gather(g);
  gone.forEach((m) => {
    m.geometry.dispose();
    m.removeFromParent();
  });
  for (const { mat, cast, all } of bins.values()) {
    put(mergeGeometries(all), mat, g).castShadow = cast;
    all.forEach((x) => x.dispose());
  }
  return g;
}

/** A polygon with rounded corners. */
export function outline(points: [number, number][], r: number) {
  const s = new THREE.Shape(), n = points.length;
  points.forEach((p, i) => {
    const a = points[(i + n - 1) % n], b = points[(i + 1) % n];
    const toward = (q: [number, number]) => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(r, l * 0.45) / l;
      return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k] as const;
    };
    const u = toward(a), v = toward(b);
    if (i) s.lineTo(u[0], u[1]);
    else s.moveTo(u[0], u[1]);
    s.quadraticCurveTo(p[0], p[1], v[0], v[1]);
  });
  s.closePath();
  return s;
}

/** A flat shape made solid, from z0 to z1, with soft edges. */
export function solid(shapes: THREE.Shape | THREE.Shape[], z0: number, z1: number, bevel = 0.2, curve = 10) {
  const g = new THREE.ExtrudeGeometry(shapes, { depth: z1 - z0 - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 5, curveSegments: curve });
  g.translate(0, 0, z0 + bevel);
  g.deleteAttribute("uv");
  return toCreasedNormals(g, 0.6);
}

/**
 * Shapes from a rule: everywhere `inside(x, y)` is above zero. This is how a letter gets a channel cut into it without
 * a geometry library: walk a grid, find where the rule crosses zero, and join the crossings up.
 */
export function shapesWhere(inside: (x: number, y: number) => number, x0: number, y0: number, x1: number, y1: number, cell = 0.05) {
  const nx = Math.ceil((x1 - x0) / cell), ny = Math.ceil((y1 - y0) / cell), f = new Float32Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) f[j * (nx + 1) + i] = inside(x0 + i * cell, y0 + j * cell);
  const at = (i: number, j: number) => f[j * (nx + 1) + i];
  const next = new Map<number, number>(), spot = new Map<number, [number, number]>();
  // Crossings are named after the grid edge they sit on: even for level edges, odd for upright ones.
  const level = (i: number, j: number) => {
    const id = (j * (nx + 1) + i) * 2, a = at(i, j), b = at(i + 1, j);
    if (!spot.has(id)) spot.set(id, [x0 + (i + a / (a - b)) * cell, y0 + j * cell]);
    return id;
  };
  const upright = (i: number, j: number) => {
    const id = (j * (nx + 1) + i) * 2 + 1, a = at(i, j), b = at(i, j + 1);
    if (!spot.has(id)) spot.set(id, [x0 + i * cell, y0 + (j + a / (a - b)) * cell]);
    return id;
  };
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const c = (at(i, j) > 0 ? 1 : 0) | (at(i + 1, j) > 0 ? 2 : 0) | (at(i + 1, j + 1) > 0 ? 4 : 0) | (at(i, j + 1) > 0 ? 8 : 0);
      if (c === 0 || c === 15) continue;
      const S = () => level(i, j), N = () => level(i, j + 1), W = () => upright(i, j), E = () => upright(i + 1, j);
      // Each step keeps the inside on its left.
      const go: Record<number, [() => number, () => number][]> = {
        1: [[S, W]], 2: [[E, S]], 3: [[E, W]], 4: [[N, E]], 5: [[S, E], [N, W]], 6: [[N, S]], 7: [[N, W]],
        8: [[W, N]], 9: [[S, N]], 10: [[W, S], [E, N]], 11: [[E, N]], 12: [[W, E]], 13: [[S, E]], 14: [[W, S]],
      };
      for (const [a, b] of go[c]) next.set(a(), b());
    }
  const loops: THREE.Vector2[][] = [];
  while (next.size) {
    const first = next.keys().next().value as number, loop: THREE.Vector2[] = [];
    for (let k: number | undefined = first; k !== undefined && next.has(k); ) {
      const p = spot.get(k)!, to: number = next.get(k)!;
      next.delete(k);
      loop.push(new THREE.Vector2(p[0], p[1]));
      k = to;
    }
    if (loop.length > 8) loops.push(thin(loop, cell * 0.07));
  }
  const outer = loops.filter((l) => THREE.ShapeUtils.area(l) > 0).map((l) => new THREE.Shape(l));
  for (const hole of loops.filter((l) => THREE.ShapeUtils.area(l) < 0)) {
    const home = outer.find((s) => contains(s.getPoints(), hole[0]));
    home?.holes.push(new THREE.Path(hole));
  }
  return outer;
}
export function contains(poly: THREE.Vector2[], p: THREE.Vector2) {
  let odd = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) odd = !odd;
  }
  return odd;
}
/** Drops points that sit on a straight line, so flat sides stay flat. */
function thin(loop: THREE.Vector2[], off: number) {
  const keep = new Uint8Array(loop.length), far = Math.floor(loop.length / 2), stack: [number, number][] = [[0, far], [far, loop.length - 1]];
  keep[0] = keep[far] = keep[loop.length - 1] = 1;
  while (stack.length) {
    const [a, b] = stack.pop()!, p = loop[a], q = loop[b], l = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    let worst = off, w = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((q.x - p.x) * (p.y - loop[i].y) - (p.x - loop[i].x) * (q.y - p.y)) / l;
      if (d > worst) {
        worst = d;
        w = i;
      }
    }
    if (w > 0) {
      keep[w] = 1;
      stack.push([a, w], [w, b]);
    }
  }
  return loop.filter((_, i) => keep[i]);
}

/** Distance from a point to a line made of short pieces. */
export function near(points: THREE.Vector2[], x: number, y: number) {
  let best = 1e9;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy || 1e-9;
    const t = clamp(((x - a.x) * dx + (y - a.y) * dy) / l);
    const ex = x - a.x - dx * t, ey = y - a.y - dy * t;
    best = Math.min(best, ex * ex + ey * ey);
  }
  return Math.sqrt(best);
}

// ---------- dominoes ----------
export interface Domino {
  x: number;
  y: number;
  z: number;
  /** Which way it falls, turned from +x. */
  heading: number;
  colour: THREE.Color;
  /** How far it leans at a given moment. */
  lean: (R: number) => number;
  /** How much bigger it is than the others. */
  size?: number;
  /** Light it gives off before it falls. */
  lit?: (R: number) => number;
}
const glowMat = lacquer("cream", { color: "#fff", roughness: 0.38, clearcoatRoughness: 0.05 }, { glow: "each", key: "domino" });

export function dominoes(list: Domino[], size: { h: number; w: number; t: number }, parent: THREE.Object3D, glow = 1.2) {
  const { h, w, t } = size;
  const g = mergeVertices(new RoundedBoxGeometry(t, h, w, 4, t * 0.2)).translate(0, h / 2, 0);
  const lit = new THREE.InstancedBufferAttribute(new Float32Array(list.length), 1);
  g.setAttribute("aGlow", lit);
  const m = new THREE.InstancedMesh(g, glowMat, list.length);
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  parent.add(m);
  list.forEach((d, i) => m.setColorAt(i, d.colour));
  const M = new THREE.Matrix4(), A = new THREE.Matrix4(), down = new Uint8Array(list.length);
  return {
    mesh: m,
    set(R: number) {
      list.forEach((d, i) => {
        const a = d.lean(R), hit = a > 0.05 ? 1 : 0;
        if (hit !== down[i]) {
          down[i] = hit;
          hear("wood", clamp((h * (d.size ?? 1)) / 7), !hit);
        }
        M.makeRotationY(d.heading).setPosition(d.x, d.y, d.z);
        if (d.size) M.multiply(A.makeScale(d.size, d.size, d.size));
        // Tips over its leading bottom edge.
        M.multiply(A.makeTranslation(t / 2, 0, 0)).multiply(A.makeRotationZ(-a)).multiply(A.makeTranslation(-t / 2, 0, 0));
        m.setMatrixAt(i, M);
        lit.array[i] = Math.max(d.lit?.(R) ?? 0, glow * clamp((a - 0.08) * 3));
      });
      m.instanceMatrix.needsUpdate = true;
      lit.needsUpdate = true;
    },
  };
}

// ---------- shared finishes ----------
export const chrome = steel();
/** For rails made by a track: chrome by day, and in the dark it lights up behind the ball. */
export const railSteel = steel({}, { glow: "trail" });
const paints = new Map<string, THREE.MeshPhysicalMaterial>();
/** A plain painted finish. Things painted the same share one material. */
export function paint(c: Colour | string, o: THREE.MeshPhysicalMaterialParameters = {}, finish?: Finish) {
  if (finish) return lacquer(c, o, finish);
  const id = c + JSON.stringify(o);
  if (!paints.has(id)) paints.set(id, lacquer(c, o));
  return paints.get(id)!;
}

/** Is this one of the finishes that many things use? Those are never thrown away. */
export const isShared = (m: THREE.Material) => m === chrome || m === railSteel || [...paints.values()].includes(m as THREE.MeshPhysicalMaterial);

/** Tells the ball about a box it should reflect. */
export const box = (at: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, c: THREE.Color, turnZ = 0, glow?: THREE.IUniform<number>): Mirrored => ({
  at,
  centre: vec(x, y, z),
  half: vec(w / 2, h / 2, d / 2),
  turn: turnZ ? new THREE.Quaternion().setFromAxisAngle(vec(0, 0, 1), turnZ) : undefined,
  colour: c,
  glow,
});

/** The rails, the ties under them and the posts that hold them up. */
export function railway(tr: import("./track").Track, parent: THREE.Object3D, { from = 0, to = tr.n, ties = 0.95, tie = "ink" as Colour, ground = undefined as ((x: number, z: number) => number) | undefined, every = 3, pick = (() => true) as (p: THREE.Vector3) => boolean } = {}) {
  const g = group(parent);
  for (const side of [0.32, -0.32]) put(tr.rail(side, 0.47, 0.07, 10, 3, from, to), railSteel, g).frustumCulled = false;
  const n = Math.max(0, Math.floor(((to - from) * tr.ds) / ties));
  if (n) {
    const im = new THREE.InstancedMesh(new RoundedBoxGeometry(0.12, 0.07, 0.86, 2, 0.03), paint(tie), n), M = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      const q = Math.min(tr.n, from + Math.round((i * ties + ties * 0.3) / tr.ds)), c = tr.P[q].clone().addScaledVector(tr.N[q], -0.565);
      im.setMatrixAt(i, M.makeBasis(tr.T[q], tr.N[q], tr.B[q]).setPosition(c));
      if (!ground || i % every || tr.N[q].y < 0.55 || !pick(c)) continue;
      const base = ground(c.x, c.z), h = c.y - base;
      if (h < 0.3) continue;
      put(rod(0.075, h), paint("cream"), g, c.x, base + h / 2, c.z);
      put(rod(0.32, 0.09, 0.3), paint("cream"), g, c.x, base + 0.045, c.z);
    }
    im.castShadow = im.receiveShadow = true;
    im.frustumCulled = false;
    g.add(im);
  }
  return g;
}

/** A coil spring standing on the floor. */
export function spring(h: number) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 130; i++) pts.push(vec(Math.cos((i / 130) * Math.PI * 12) * 0.42, (i / 130) * h, Math.sin((i / 130) * Math.PI * 12) * 0.42));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 260, 0.07, 8);
}

/** A block falling over from upright: its lean `u` seconds after it is let go, and when it lands. */
export function fall(h: number, shove: number, bounce = 0.16) {
  const dt = 1 / 480, table: number[] = [];
  let a = 0, v = shove, lands = 0;
  for (let i = 0; i < 480 * 3; i++) {
    table.push(a);
    v += ((1.5 * G) / h) * Math.sin(Math.max(a, 0.02)) * dt;
    a += v * dt;
    if (a > Math.PI / 2) {
      a = Math.PI / 2;
      lands ||= i * dt;
      v = v > 0.5 ? -v * bounce : 0;
    }
  }
  return { lands, at: (u: number) => (u <= 0 ? 0 : table[Math.min(table.length - 1, Math.round(u / dt))]) };
}
