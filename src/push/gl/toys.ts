import * as THREE from "three";
import { block, chrome, fuse, group, outline, paint, put, rod, solid } from "./parts";
import { colour, lacquer } from "./set";
import { lettering, widthOf } from "./type";

// The things on the two tables. Each stands on y = 0, points along its own x, and shows its side to +z.
type Glow = THREE.IUniform<number>;
const COAL = "#17181f", WARM = "#ffe7ab", CHAI = "#b9722f";
const across = (g: THREE.BufferGeometry) => g.rotateX(Math.PI / 2);
const flat = (m: THREE.Mesh) => ((m.castShadow = false), m);

/** A black and yellow Mumbai taxi, 5.5 long. */
export function taxi(parent: THREE.Object3D, glow: Glow) {
  const g = group(parent), black = paint(COAL), yellow = paint("gold"), light = lacquer(WARM, {}, { glow }), pale = lacquer("cream", { roughness: 0.8, clearcoat: 0 }, { glow });
  put(solid(outline([[-2.7, 0.42], [2.7, 0.42], [2.74, 1.24], [1.4, 1.52], [-1.7, 1.52], [-2.72, 1.38]], 0.24), -1.12, 1.12, 0.14), black, g);
  put(solid(outline([[-1.85, 1.44], [1.36, 1.44], [0.72, 2.5], [-1.3, 2.5]], 0.26), -0.99, 0.99, 0.14), yellow, g);
  for (const z of [-1, 1]) {
    for (const p of [[[0.02, 1.6], [0.98, 1.6], [0.56, 2.28], [0.02, 2.28]], [[-1.42, 1.6], [-0.12, 1.6], [-0.12, 2.28], [-1.12, 2.28]]] as [number, number][][])
      flat(put(solid(outline(p, 0.1), z * 0.995 - 0.02, z * 0.995 + 0.02, 0.008, 4), light, g));
    const word = lettering("TAXI", 0.62, { align: "middle", curve: 5 });
    flat(put(z < 0 ? word.rotateY(Math.PI) : word, pale, g, -0.1, 0.98, z * 1.127));
    for (const x of [-1.68, 1.68]) {
      put(across(rod(0.5, 0.34)), black, g, x, 0.5, z * 1.0);
      put(across(rod(0.25, 0.37)), chrome, g, x, 0.5, z * 1.0);
    }
    put(new THREE.SphereGeometry(0.2, 18, 12), light, g, 2.68, 0.98, z * 0.76);
    put(new THREE.SphereGeometry(0.13, 14, 10), paint("red"), g, -2.68, 0.98, z * 0.86);
  }
  for (const [x, y, h, tilt] of [[1.08, 1.95, 0.8, 0.55], [-1.62, 1.95, 0.78, -0.47]] as const) {
    const w = put(block(0.05, h, 1.6, 0.02), light, g, x, y, 0);
    w.rotation.z = tilt;
  }
  for (const x of [-2.82, 2.82]) put(block(0.16, 0.2, 2.36, 0.07), chrome, g, x, 0.62, 0);
  // The luggage rack on the roof.
  for (const z of [-0.72, 0.72]) put(rod(0.045, 1.6).rotateZ(Math.PI / 2), chrome, g, -0.28, 2.72, z);
  for (const x of [-1, -0.28, 0.44]) put(across(rod(0.045, 1.44)), chrome, g, x, 2.72, 0);
  return fuse(g);
}

/** A red double-decker, 8 long. */
export function bus(parent: THREE.Object3D, glow: Glow) {
  const g = group(parent), red = paint("red"), light = lacquer(WARM, {}, { glow }), black = paint(COAL), cream = paint("cream");
  put(block(8, 5.3, 2.7, 0.34), red, g, 0, 3.2, 0);
  put(block(7.4, 0.2, 2.2, 0.09), cream, g, 0, 5.9, 0);
  put(block(8.05, 0.3, 2.76, 0.1), cream, g, 0, 3.22, 0);
  put(block(7.7, 0.4, 2.4, 0.1), black, g, 0, 0.62, 0);
  for (const z of [-1, 1]) {
    for (let i = 0; i < 6; i++) put(block(1.02, 1.12, 0.06, 0.03), light, g, -3.1 + i * 1.24, 4.5, z * 1.35).castShadow = false;
    for (let i = 0; i < 5; i++) put(block(1.02, 1.05, 0.06, 0.03), light, g, -3.1 + i * 1.24, 2.15, z * 1.35).castShadow = false;
    for (const x of [-2.4, 2.5]) {
      put(across(rod(0.66, 0.36)), black, g, x, 0.66, z * 1.16);
      put(across(rod(0.32, 0.4)), chrome, g, x, 0.66, z * 1.16);
    }
    put(new THREE.SphereGeometry(0.19, 18, 12), light, g, 3.98, 1.15, z * 0.92);
  }
  for (const x of [-4, 4]) for (const y of [2.15, 4.5]) put(block(0.06, 1.12, 2, 0.03), light, g, x, y, 0).castShadow = false;
  return fuse(g);
}

/** Cutting chai: half a glass of tea. */
export function chai(parent: THREE.Object3D) {
  const g = group(parent), clear = lacquer("#eaf6ff", { transparent: true, opacity: 0.34, roughness: 0.04, depthWrite: false });
  put(rod(0.44, 1.2, 0.53), paint(CHAI, { roughness: 0.3 }), g, 0, 0.84, 0);
  put(rod(0.51, 0.05), paint("#dba569", { roughness: 0.6, clearcoat: 0 }), g, 0, 1.45, 0);
  put(rod(0.46, 0.2, 0.48), paint("sky", { roughness: 0.1 }), g, 0, 0.1, 0);
  put(new THREE.TorusGeometry(0.645, 0.035, 8, 40).rotateX(Math.PI / 2), paint("cream", { roughness: 0.1 }), g, 0, 2.02, 0);
  fuse(g);
  const shell = put(new THREE.LatheGeometry([[0.5, 0.02], [0.52, 0.5], [0.58, 1.3], [0.645, 2.02]].map(([x, y]) => new THREE.Vector2(x, y)), 40), clear, g);
  shell.castShadow = false;
  return { g, clear };
}

/** A tiffin carrier: four steel tins in a clip. 4.4 high, and it stands with its front edge on x = 0. */
export function dabba(parent: THREE.Object3D) {
  const g = group(parent), R = 1.05;
  for (let i = 0; i < 4; i++) {
    const line = [[0, 0], [R - 0.12, 0], [R - 0.03, 0.05], [R, 0.14], [R, 0.74], [R - 0.03, 0.83], [R - 0.12, 0.88], [0, 0.88]].map(([x, y]) => new THREE.Vector2(x, y));
    put(new THREE.LatheGeometry(line, 48), chrome, g, -R, 0.06 + i * 0.9, 0);
    if (i) put(rod(R - 0.06, 0.05), paint("red"), g, -R, 0.045 + i * 0.9, 0);
  }
  for (const z of [-1, 1]) put(block(0.34, 3.7, 0.08, 0.03), chrome, g, -R, 1.95, z * (R + 0.06));
  put(new THREE.TorusGeometry(R + 0.06, 0.075, 10, 32, Math.PI).rotateY(Math.PI / 2).scale(1, 0.62, 1), chrome, g, -R, 3.76, 0);
  return fuse(g);
}

/** A yellow station board with black letters. Read from +z. */
export function board(parent: THREE.Object3D, text: string, size: number, glow: Glow, high = 2) {
  const g = group(parent), w = widthOf(text, size) + size * 1.1, h = size * 1.42;
  put(block(w, h, 0.34, 0.1), lacquer("#ffcf2e", { roughness: 0.45, clearcoat: 0 }, { glow }), g, 0, high + h / 2, 0);
  flat(put(lettering(text, size, { align: "middle", curve: 10 }), paint(COAL, { roughness: 0.8, clearcoat: 0 }), g, 0, high + h / 2, 0.182));
  for (const x of [-1, 1]) put(rod(0.13, high + h + 0.35), paint("cream"), g, x * (w / 2 - 0.5), (high + h + 0.35) / 2, -0.26);
  return { g: fuse(g), w, h };
}

/** A railway signal: the arm falls to let the train go. */
export function signal(parent: THREE.Object3D, stop: Glow, go: Glow) {
  const g = group(parent), arm = group(g, 0, 5.6, 0);
  put(rod(0.13, 6.2), paint("cream"), g, 0, 3.1, -0.2);
  put(new THREE.SphereGeometry(0.24, 20, 14), paint("red"), g, 0, 6.35, -0.2);
  put(rod(0.42, 0.14, 0.38), paint(COAL), g, 0, 0.07, -0.2);
  put(new THREE.SphereGeometry(0.2, 18, 12), lacquer("red", {}, { glow: stop }), g, 0, 4.6, 0.06);
  put(new THREE.SphereGeometry(0.2, 18, 12), lacquer("#2fc07a", {}, { glow: go }), g, 0, 4.05, 0.06);
  fuse(Object.assign(arm, { userData: { apart: true } }));
  put(block(2.3, 0.52, 0.12, 0.05), paint("red"), arm, 1.05, 0, 0);
  put(block(0.26, 0.53, 0.14, 0.02), paint("cream"), arm, 1.7, 0, 0);
  put(across(rod(0.17, 0.3)), chrome, arm);
  fuse(arm);
  return { g: fuse(g), arm };
}

/** Engine, coach and a flat wagon that carries the red bowl. They stand on the rails at y = 0. */
export function train(parent: THREE.Object3D, glow: Glow) {
  const cobalt = paint("cobalt"), coal = paint(COAL), red = paint("red"), gold = paint("gold"), cream = paint("cream"), light = lacquer(WARM, {}, { glow }), light2 = lacquer("butter", {}, { glow });
  const wheels = (g: THREE.Object3D, xs: number[], r = 0.42) => xs.forEach((x) => [-0.84, 0.84].forEach((z) => (put(across(rod(r, 0.2)), red, g, x, r, z), put(across(rod(r * 0.34, 0.24)), chrome, g, x, r, z))));

  const engine = group(parent);
  put(block(4.9, 0.36, 2, 0.1), coal, engine, 0, 1.02, 0);
  put(rod(0.92, 3).rotateZ(Math.PI / 2), cobalt, engine, 0.75, 2.02, 0);
  put(rod(0.95, 0.5).rotateZ(Math.PI / 2), coal, engine, 2.1, 2.02, 0);
  for (const x of [-0.3, 0.7, 1.72]) put(rod(0.945, 0.1).rotateZ(Math.PI / 2), gold, engine, x, 2.02, 0);
  put(rod(0.28, 1, 0.4), coal, engine, 1.95, 3.2, 0);
  put(rod(0.45, 0.14), gold, engine, 1.95, 3.72, 0);
  put(new THREE.SphereGeometry(0.36, 20, 14), gold, engine, 0.4, 2.98, 0);
  put(block(1.8, 2.5, 2.1, 0.12), cobalt, engine, -1.55, 2.4, 0);
  put(block(2.2, 0.2, 2.5, 0.09), cream, engine, -1.55, 3.74, 0);
  for (const z of [-1.06, 1.06]) put(block(0.95, 0.85, 0.06, 0.03), light, engine, -1.55, 2.95, z).castShadow = false;
  for (const x of [-2.46, -0.64]) put(block(0.05, 0.75, 1.3, 0.02), light, engine, x, 2.98, 0).castShadow = false;
  put(new THREE.SphereGeometry(0.27, 20, 14), light2, engine, 2.4, 2.35, 0);
  put(block(0.22, 0.5, 2.1, 0.08), red, engine, 2.52, 0.98, 0);
  wheels(engine, [-1.5, -0.1, 1.3], 0.54);
  fuse(engine);
  const rods = [-1, 1].map((z) => put(block(3.2, 0.13, 0.1, 0.04), chrome, engine, 0, 0, z * 1.02));

  const coach = group(parent);
  put(block(4.6, 1.3, 2.1, 0.16), cobalt, coach, 0, 1.55, 0);
  put(block(4.56, 1.35, 2.06, 0.14), cream, coach, 0, 2.65, 0);
  put(block(4.8, 0.22, 2.3, 0.1), red, coach, 0, 3.4, 0);
  put(block(4.4, 0.3, 1.8, 0.08), coal, coach, 0, 0.86, 0);
  for (const z of [-1.04, 1.04]) for (let i = 0; i < 4; i++) put(block(0.78, 0.76, 0.06, 0.03), light, coach, -1.62 + i * 1.08, 2.62, z).castShadow = false;
  put(block(0.05, 0.8, 1.2, 0.02), light, coach, -2.29, 2.62, 0).castShadow = false;
  wheels(coach, [-1.6, -0.85, 0.85, 1.6]);
  fuse(coach);

  const wagon = group(parent);
  for (const z of [-0.98, 0.98]) put(block(3.2, 0.3, 0.2, 0.06), coal, wagon, 0, 0.8, z);
  for (const x of [-1.32, 1.32]) put(block(0.56, 0.3, 2.1, 0.06), coal, wagon, x, 0.8, 0);
  wheels(wagon, [-1.15, 1.15], 0.4);
  put(rod(0.07, 1).rotateZ(Math.PI / 2), chrome, wagon, 1.9, 0.8, 0);
  put(rod(0.07, 0.9).rotateZ(Math.PI / 2), chrome, coach, 2.6, 0.9, 0);
  fuse(wagon);
  return { engine, coach, wagon, rods };
}

/** An umbrella that can fold. Its shaft stands on x = 0; the hook at the bottom goes round (0, 0). */
export function umbrella(parent: THREE.Object3D, glow: Glow, { size = 4.1, high = 5.7 } = {}) {
  const g = group(parent), RIBS = 8, S = 8, T = 12;
  put(rod(0.075, high), chrome, g, 0.3, high / 2, 0);
  put(new THREE.TorusGeometry(0.3, 0.1, 12, 28, Math.PI), paint("red"), g, 0, 0, 0).rotation.z = Math.PI;
  put(new THREE.SphereGeometry(0.1, 12, 10), paint("red"), g, -0.3, 0, 0);
  put(rod(0.105, 1), paint("red"), g, 0.3, 0.5, 0);
  put(rod(0.03, 0.5, 0.07).rotateX(Math.PI), chrome, g, 0.3, high + 0.2, 0);
  fuse(g);
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(RIBS * (S + 1) * (T + 1) * 3), col = new Float32Array(pos.length), idx: number[] = [], red = colour("red"), cream = colour("cream");
  for (let k = 0, v = 0; k < RIBS; k++)
    for (let i = 0; i <= S; i++)
      for (let j = 0; j <= T; j++, v++) {
        (k % 2 ? cream : red).toArray(col, v * 3);
        if (i < S && j < T) idx.push(v, v + T + 1, v + 1, v + 1, v + T + 1, v + T + 2);
      }
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  const cloth = put(geo, lacquer("cream", { color: "#fff", vertexColors: true, side: THREE.DoubleSide, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4 }, { glow, key: "cloth" }), g, 0.3, high, 0);
  cloth.frustumCulled = false;
  let was = -1;
  return {
    g, cloth,
    /** 0 is folded, 1 is open. */
    open(o: number) {
      if (Math.abs(o - was) < 1e-4) return;
      was = o;
      // Follow a rib from the top: how steep it runs decides how far out it gets.
      const out = [0], down = [0], len = size * 1.12;
      for (let j = 1; j <= T; j++) {
        const u = (j - 0.5) / T, steep = 0.05 + (1.5 - 0.92 * u ** 1.3 - 0.05) * o;
        out.push(out[j - 1] + (Math.sin(steep) * len) / T);
        down.push(down[j - 1] - (Math.cos(steep) * len) / T);
      }
      for (let k = 0, v = 0; k < RIBS; k++)
        for (let i = 0; i <= S; i++) {
          const a = ((k + i / S) / RIBS) * Math.PI * 2, slack = Math.sin((i / S) * Math.PI);
          for (let j = 0; j <= T; j++, v++) {
            const u = j / T, r = 0.05 + out[j] * (1 - slack * (0.055 + 0.3 * (1 - Math.min(1, o))) * u);
            pos[v * 3] = r * Math.cos(a);
            pos[v * 3 + 1] = down[j] + slack * u * u * 0.3 * o;
            pos[v * 3 + 2] = r * Math.sin(a);
          }
        }
      geo.attributes.position.needsUpdate = true;
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
    },
  };
}

/** The mouth of a tunnel, looking along +x. */
export function mouth(parent: THREE.Object3D) {
  const g = group(parent), inside = (s: THREE.Shape | THREE.Path, w: number, h: number) => s.lineTo(w, -0.7).lineTo(w, h - w).absarc(0, h - w, w, 0, Math.PI, false).lineTo(-w, -0.7);
  const outer = new THREE.Shape(), hole = new THREE.Shape();
  outer.moveTo(-2.15, -0.7);
  // Down the outside, and back up along the opening.
  outer.lineTo(-1.6, -0.7).lineTo(-1.6, 2.9).absarc(0, 2.9, 1.6, Math.PI, 0, true).lineTo(1.6, -0.7);
  inside(outer, 2.15, 5.1);
  hole.moveTo(-1.62, -0.7);
  inside(hole, 1.62, 4.52);
  put(solid(outer, 0, 1.5, 0.08, 20).rotateY(Math.PI / 2), paint("cream"), g);
  const dark = new THREE.ShapeGeometry(hole, 20).rotateY(Math.PI / 2);
  dark.deleteAttribute("uv");
  flat(put(dark, paint("#0a0d24", { side: THREE.DoubleSide, roughness: 1, clearcoat: 0 }), g, 0.5, 0, 0));
  return fuse(g);
}

/** A hill cut into layers like a map, each a little smaller and lighter than the one below. */
export function hill(parent: THREE.Object3D, wide: number, levels: number, layer: number, seed: number, { flatTop = 0, long = 1, paints = ["#0f7a52", "#26985f", "#53b56c", "#8fcf7c", "#cbe48e"] } = {}) {
  return Array.from({ length: levels }, (_, k) => {
    const u = k / levels, r = wide * (flatTop ? 1 - u * flatTop : 1 - 0.8 * u ** 1.25), pts: THREE.Vector2[] = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2, q = r * (1 + 0.09 * Math.sin(2 * a + seed) + 0.055 * Math.sin(3 * a + seed * 2.3 + u) + 0.03 * Math.sin(5 * a + seed * 4.1 - u * 2));
      pts.push(new THREE.Vector2(q * Math.cos(a) * long, q * Math.sin(a)));
    }
    const s = new THREE.Shape();
    s.moveTo(pts[39].x, pts[39].y).splineThru(pts);
    const g = group(parent);
    put(solid(s, k * layer - 0.7, (k + 1) * layer, 0.16, 2).rotateX(-Math.PI / 2), paint(paints[Math.min(paints.length - 1, Math.round((k / Math.max(1, levels - 1)) * (paints.length - 1)))], { roughness: 0.5, clearcoat: 0 }), g);
    return g;
  });
}

/** The sun as a gold coin on a rod, or the moon at night. */
export function heaven(parent: THREE.Object3D, glow: Glow) {
  const g = group(parent), sun = group(g), moon = group(g), R = 2.3;
  put(rod(R, 0.5).rotateX(Math.PI / 2), lacquer("gold", { roughness: 0.3 }, { glow }), sun);
  const ray = lacquer("orange", {}, { glow });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, m = put(block(0.95, 0.42, 0.34, 0.14), ray, sun, Math.cos(a) * (R + 0.85), Math.sin(a) * (R + 0.85), 0);
    m.rotation.z = a;
  }
  const c = new THREE.Shape();
  c.absarc(0, 0, R, 0.62, Math.PI * 2 - 0.62, false);
  c.absarc(R * 0.95, 0, R * 0.6, Math.PI * 2 - 1.75, 1.75, true);
  put(solid(c, -0.25, 0.25, 0.1, 40).rotateZ(0.5), lacquer("cream", { roughness: 0.4 }, { glow }), moon);
  fuse(sun);
  fuse(moon);
  const pole = put(rod(0.09, 1).translate(0, 0.5, 0), chrome, parent);
  return { g, sun, moon, pole };
}
