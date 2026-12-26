import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import type { Colour } from "../colours";
import type { Above } from "./above";
import { BALL, type Mirrored } from "./ball";
import type { Chapter } from "./chapter";
import { basin } from "./fill";
import { clamp, G, lin, mix, ring, rng, step } from "./maths";
import { block, box, chrome, group, isShared, outline, paint, put, rod, solid, spring, vec } from "./parts";
import { colour, lacquer } from "./set";
import { see } from "./shots";
import { Tape } from "./tape";
import { CAP, font, widthOf } from "./type";
import { type Hit } from "./score";

const TIP = 0.42, WAIT = 0.85; // the camera comes down first
const TINTS: Colour[] = ["cream", "cream", "cream", "cream", "cream", "butter", "butter", "butter", "gold", "pink", "pink", "sky"];

/**
 * A tank of little balls and a slab with CONTACT ME cut into it. The ball drops on the heap, its weight opens the gate,
 * and they all run out over the slab and fill the letters. The ball was on top, so it leaves last: it is the full stop.
 */
export function buildContact(tall: boolean, before: Chapter): Chapter {
  const { place, turned, home, goal: cup0 } = before as Above, T0 = before.events.END, dt = Tape.dt, rand = rng(21);
  const SMALL = tall ? 0.19 : 0.21, D = SMALL * 2, UP = D * 0.87; // the little balls, and how high a layer of them is
  const root = new THREE.Group(), seen: Mirrored[] = [];
  /** x to the right on the screen, z towards the viewer, both from the cup. */
  const world = (x: number, y: number, z: number) => place(home.x + x, y, home.z + z), foot = world(0, 0, 0);
  const bay = group(root, foot.x, 0, foot.z);
  bay.rotation.y = turned;

  // The balls run right on a wide screen and towards the viewer on a tall one. `a` is along the run, `b` across it.
  const X = (a: number, b: number) => (tall ? b : a), Z = (a: number, b: number) => (tall ? a : b);

  // ---------- the letters ----------
  const S = tall ? 0.7 : 1.05, PIT = tall ? 0.42 : 0.72, F = S + 0.75, SLOPE = 2.2; // slab, how deep the letters are, tank floor, chute
  const THICK = tall ? 1.24 : 4.4, BACK = tall ? -0.5 : 1.7, GATE = BACK + THICK, EDGE = GATE + SLOPE;
  // The typeface is very wide. Drawn taller, it looks right from the height the camera ends at.
  const tight = -0.02, DOT = tall ? 1.2 : 0.98, LEFT = tall ? 1.7 : EDGE + 1.3, B = 26;
  const lines = tall
    ? [{ text: "CONTACT", size: B / widthOf("CONTACT", 1, { tight }), base: 0, high: 1.4 }, { text: "ME", size: (B - DOT * 2 - 0.9) / widthOf("ME", 1, { tight }), base: 0, high: 1.05 }]
    : [{ text: "CONTACT ME", size: 4.25, base: (4.25 * CAP * 1.5) / 2, high: 1.5 }];
  if (tall) {
    lines[0].base = EDGE + 1.3 + lines[0].size * CAP * lines[0].high;
    lines[1].base = lines[0].base + 1.15 + lines[1].size * CAP * lines[1].high;
  }
  const last = lines[lines.length - 1], ends = LEFT + widthOf(last.text, last.size, { tight });
  const dot = { x: ends + DOT + (tall ? 0.5 : 0.15), z: last.base - DOT }, dotA = tall ? dot.z : dot.x, dotB = tall ? dot.x : dot.z;
  const x0 = tall ? LEFT - 1.4 : EDGE, x1 = tall ? LEFT + B + 1.4 : dot.x + DOT + 1.5, ACROSS = tall ? x1 - x0 : 9.4, z0 = tall ? EDGE : -ACROSS / 2, z1 = tall ? last.base + 1.5 : ACROSS / 2, MID = tall ? (x0 + x1) / 2 : 0;

  const holes: THREE.Path[] = [], islands: THREE.Shape[] = [], slots: { x: number; z: number; y: number; late: number }[] = [];
  const shift = (p: THREE.Vector2[], x: number, z: number) => p.map((q) => new THREE.Vector2(q.x + x, q.y - z));
  const basins = new Map<string, ReturnType<typeof basin>>(), layers = tall ? 1 : 2, rim = S - SMALL * 0.5;
  for (const { text, size, base, high } of lines) {
    let x = LEFT;
    for (const c of text) {
      const shapes = font.generateShapes(c, size).map((s) => {
        const up = (p: THREE.Vector2[]) => p.map((q) => new THREE.Vector2(q.x, q.y * high)), out = new THREE.Shape(up(s.getPoints(8)));
        out.holes.push(...s.holes.map((h) => new THREE.Path(up(h.getPoints(8)))));
        return out;
      });
      for (const s of shapes) {
        holes.push(new THREE.Path(shift(s.getPoints(8), x, base)));
        islands.push(...s.holes.map((h) => new THREE.Shape(shift(h.getPoints(8), x, base))));
      }
      const key = c + size, pour = shapes.length ? (basins.get(key) ?? basin(shapes, SMALL)) : undefined;
      if (pour) {
        basins.set(key, pour);
        for (let l = 0; l < layers; l++) for (const [u, v] of pour(rand)) slots.push({ x: x + u, z: base - v, y: rim - (layers - 1 - l) * 0.3 + (rand() - 0.5) * 0.05, late: l * 1.1 + rand() * 0.7 });
      }
      x += widthOf(c, size) + tight * size;
    }
  }
  const ringHole = new THREE.Path().absarc(dot.x, -dot.z, DOT, 0, Math.PI * 2, true), plate = outline([[x0, -z1], [x1, -z1], [x1, -z0], [x0, -z0]], 0.7);
  plate.holes.push(...holes, ringHole);
  const lie = (g: THREE.BufferGeometry) => g.rotateX(-Math.PI / 2), glowS = { value: 0 }, slabSkin = lacquer("red", { roughness: 0.36, clearcoat: tall ? 0.25 : 1 }, { glow: glowS });
  put(lie(solid([plate, ...islands], 0, S, 0.07, 6)), slabSkin, bay);
  put(block(x1 - x0 - 0.5, 0.1, z1 - z0 - 0.5, 0.04), paint("#7a1206", { roughness: 0.8, clearcoat: 0 }), bay, (x0 + x1) / 2, S - PIT - 0.05, (z0 + z1) / 2);
  seen.push(box(bay, (x0 + x1) / 2, S / 2, (z0 + z1) / 2, x1 - x0, S, z1 - z0, colour("red")));
  // The hollow for the full stop.
  const dish: THREE.Vector2[] = [], RHO = (DOT * DOT + 0.5 * 0.5) / (2 * 0.5);
  for (let i = 0; i <= 14; i++) {
    const r = (i / 14) * (DOT + 0.02);
    dish.push(new THREE.Vector2(r, S - 0.5 - 0.02 + RHO - Math.sqrt(RHO * RHO - r * r)));
  }
  put(new THREE.LatheGeometry(dish, 48), paint("butter", { side: THREE.DoubleSide, roughness: 0.3 }), bay, dot.x, 0, dot.z);
  put(new THREE.TorusGeometry(DOT + 0.03, 0.07, 10, 56).rotateX(Math.PI / 2), chrome, bay, dot.x, S, dot.z);

  // ---------- the tank ----------
  const na = Math.floor((THICK - 0.02) / (D * 1.02)), nb = Math.floor((ACROSS - 0.3) / (D * 1.03)), per = na * nb, STRAY = tall ? 0 : 34, N = slots.length + STRAY, ROWS = N / per, HIGH = ROWS * UP + 0.75;
  const tank = group(bay), LIFT = F - 0.32, glass = lacquer("#eaf6ff", { transparent: true, opacity: 0.16, roughness: 0.04, depthWrite: false, side: THREE.DoubleSide }), OPEN_AT = 1.16;
  const along = (len: number, high: number, across: number, r: number) => (tall ? block(across, high, len, r) : block(len, high, across, r));
  const put2 = <M extends THREE.Material>(g: THREE.BufferGeometry, m: M, parent: THREE.Object3D, a: number, y: number, b: number) => put(g, m, parent, X(a, b), y, Z(a, b));
  put2(along(THICK + 0.3, 0.32, ACROSS + 0.2, 0.1), paint("ink"), tank, (BACK + GATE) / 2, F - 0.16, MID);
  const pane = (len: number, high: number, across: number, a: number, y: number, b: number) => (put2(along(len, high, across, 0.02), glass, tank, a, y, b).castShadow = false);
  pane(0.07, HIGH, ACROSS, BACK - 0.05, F + HIGH / 2, MID);
  pane(0.07, HIGH - OPEN_AT, ACROSS, GATE + 0.05, F + OPEN_AT + (HIGH - OPEN_AT) / 2, MID);
  for (const s of [-1, 1]) pane(THICK, HIGH, 0.07, (BACK + GATE) / 2, F + HIGH / 2, MID + (s * ACROSS) / 2);
  for (const a of [BACK - 0.05, GATE + 0.05]) {
    for (const s of [-1, 1]) put2(rod(0.09, HIGH + 0.06), chrome, tank, a, F + HIGH / 2, MID + (s * ACROSS) / 2);
    put2(along(0.17, 0.17, ACROSS + 0.18, 0.08), chrome, tank, a, F + HIGH, MID);
  }
  for (const s of [-1, 1]) put2(along(THICK, 0.17, 0.17, 0.08), chrome, tank, (BACK + GATE) / 2, F + HIGH, MID + (s * ACROSS) / 2);
  const gate = group(tank);
  put2(along(0.14, OPEN_AT, ACROSS - 0.1, 0.05), paint("butter", { roughness: 0.3 }), gate, GATE + 0.17, F + OPEN_AT / 2, MID);
  const coils = [-1, 1].flatMap((s) => [BACK + 0.6, GATE - (tall ? 0.1 : 0.6)].map((a) => put2(spring(1), chrome, bay, tall ? (BACK + GATE) / 2 : a, 0, MID + s * (ACROSS / 2 - (tall ? (a === BACK + 0.6 ? 0.9 : ACROSS * 0.3) : 0.8)))));
  // The chute down to the slab.
  const drop = F - S, tilt = Math.atan2(drop, SLOPE), chute = put2(along(Math.hypot(drop, SLOPE) + 0.1, 0.12, ACROSS, 0.05), paint("cream", { roughness: 0.4 }), bay, (GATE + EDGE) / 2 + 0.06, (F + S) / 2 - 0.08, MID);
  if (tall) chute.rotation.x = tilt;
  else chute.rotation.z = -tilt;
  seen.push(box(tank, X((BACK + GATE) / 2, MID), F - 0.16, Z((BACK + GATE) / 2, MID), X(THICK, ACROSS), 0.32, Z(THICK, ACROSS), colour("ink")));

  // ---------- how the balls run ----------
  const DRAIN = tall ? 2.7 : 3.3, PACE = DRAIN / ROWS, v0 = THICK / PACE, v1 = Math.sqrt(v0 * v0 + 43 * drop), push = (v1 * v1 - v0 * v0) / (2 * SLOPE), slow = tall ? 0.9 : 1.15, TC = (v1 - v0) / push;
  /** How far past the gate something is, `u` seconds after it left. */
  const run = (u: number) => (u < TC ? u * (v0 + 0.5 * push * u) : SLOPE + (u - TC) * (v1 - 0.5 * slow * (u - TC)));
  const when = (s: number) => (s < SLOPE ? (Math.sqrt(v0 * v0 + 2 * push * s) - v0) / push : TC + (v1 - Math.sqrt(Math.max(1, v1 * v1 - 2 * slow * (s - SLOPE)))) / slow);
  const speed = (u: number) => (u < TC ? v0 + push * u : v1 - slow * (u - TC));
  const slope = (a: number) => mix(F, S, lin(GATE, EDGE, a));

  // ---------- the steel ball, up to the gate ----------
  const tape = new Tape(T0, BALL), lay = vec(cup0.x, home.y + BALL - 0.86, cup0.z), GO = T0 + WAIT + TIP;
  while (tape.t < GO) tape.add(lay);
  const full = F + ROWS * UP + SMALL + BALL - 0.2, p = { x: 0, y: home.y + BALL - 0.86, z: 0 };
  for (let vy = 0; p.y > full; vy -= G * dt) {
    p.x += (tall ? 5 : 6.4) * dt;
    p.y += vy * dt;
    tape.add(world(p.x, Math.max(p.y, full), p.z));
  }
  const HIT = tape.t, OPEN = HIT + 0.2, EMPTY = OPEN + DRAIN;
  /** How many layers have left. */
  const gone = (R: number) => clamp((R - OPEN) / PACE, 0, ROWS + 2), sink = (R: number) => -0.2 * (R < HIT ? 0 : 1 - Math.exp(-(R - HIT) * 7) * Math.cos((R - HIT) * 15)) * (1 - 0.8 * step(OPEN, EMPTY, R));
  const surface = (R: number) => Math.max(F + BALL, full - gone(R) * UP) + sink(R);
  // It hops over the heap to the lane that leads to the full stop.
  const hops = tall ? 5 : 2, from = { a: tall ? p.z : p.x, b: tall ? p.x : p.z }, seat = { a: (BACK + GATE) / 2, b: dotB }, long = tall ? 0.46 : 0.4;
  for (let i = 0, t0 = HIT; i < hops; i++) {
    const len = long * (tall ? 1 - i * 0.05 : 1 - i * 0.4), u0 = i / hops, u1 = (i + 1) / hops;
    for (; tape.t < t0 + len; ) {
      const t = tape.t - t0, u = mix(u0, u1, t / len), a = mix(from.a, seat.a, u), b = mix(from.b, seat.b, u);
      tape.add(world(X(a, b), surface(tape.t) + 0.5 * G * t * (len - t) * 0.8, Z(a, b)));
    }
    t0 = tape.t;
  }
  while (tape.t < EMPTY) tape.add(world(X(seat.a, seat.b), surface(tape.t), Z(seat.a, seat.b)), undefined, 0.2);
  while (tape.t < EMPTY + (GATE - seat.a) / v0) {
    const a = seat.a + (tape.t - EMPTY) * v0;
    tape.add(world(X(a, dotB), F + BALL, Z(a, dotB)));
  }
  // ---------- and on to its place ----------
  const OUT = tape.t, HOME = OUT + when(dotA - DOT * 0.55 - GATE), vh = speed(HOME - OUT);
  while (tape.t < HOME) {
    const a = GATE + run(tape.t - OUT);
    tape.add(world(X(a, dotB), slope(a) + BALL + (a > EDGE + 1 ? 0.018 * Math.sin(a * 7.3) * Math.sin(a * 2.9) : 0), Z(a, dotB)));
  }
  for (const t0 = HOME; tape.t < HOME + 2.5; ) {
    // It swings from side to side in the hollow until it lies still.
    const u = tape.t - t0, w = 10.5, k = 3.1, amp = Math.min(vh, 7.5) / w, r = -DOT * 0.55 * Math.exp(-u * k) * Math.cos(u * w) + amp * Math.exp(-u * k) * Math.sin(u * w), low = S - 0.5 + (r * r) / (2 * (RHO - BALL)) + BALL;
    tape.add(world(X(dotA + r, dotB), mix(S + BALL, low, step(0, 0.13, u)), Z(dotA + r, dotB)));
  }
  const END = tape.t - 0.2;

  // ---------- every little ball's way ----------
  const order = slots.map((s) => ({ ...s, a: tall ? s.z : s.x, b: tall ? s.x : s.z, key: 0 }));
  order.forEach((s) => (s.key = s.a + s.late));
  order.sort((a, b) => a.key - b.key);
  // The odd ones run past everything and off the end.
  for (let i = 0; i < STRAY; i++) order.splice(Math.floor(N * (0.3 + 0.68 * rand())), 0, { a: 1e3, b: (rand() - 0.5) * (ACROSS - 1), x: 0, z: 0, y: 0, late: 0, key: 1e3 });
  for (let i = 0; i < N; i += nb) {
    const lane = order.slice(i, i + nb).sort((a, b) => a.b - b.b);
    order.splice(i, lane.length, ...lane);
  }
  const END_A = tall ? z1 : x1, way = order.map((s, i) => {
    const row = Math.floor(i / per), q = i - row * per, col = Math.floor(q / nb), lane = q % nb;
    const a0 = GATE - SMALL - 0.03 - col * (THICK / na) + (rand() - 0.5) * 0.05, b0 = MID - ACROSS / 2 + 0.15 + (lane + 0.5 + (row % 2) * 0.35) * ((ACROSS - 0.3) / (nb + 0.35)) + (rand() - 0.5) * 0.05;
    const leave = OPEN + PACE * (row + (GATE - a0) / THICK) + (rand() - 0.5) * (tall ? 0.2 : 0.05), stray = s.a > 900, stop = stray ? END_A : s.a - 0.3, at = leave + when(stop - GATE), v = speed(at - leave);
    return { row, a0, b0, leave, at, stop, a: s.a, b: s.b, y: s.y, v, stray, side: (rand() - 0.5) * 5, roll: 1.2 + rand() * 2.6, skew: rand() };
  });
  /** Off the end of the slab: falls, bounces twice and rolls out. */
  function off(w: (typeof way)[number], u: number, out: THREE.Vector3) {
    const f1 = Math.sqrt((2 * S) / G), f2 = f1 * 0.9, f3 = f1 * 0.45, far = w.stop + w.roll * (1 - Math.exp((-u * w.v) / w.roll));
    const y = u < f1 ? S - 0.5 * G * u * u : u < f1 + f2 ? 0.5 * G * (u - f1) * (f1 + f2 - u) : u < f1 + f2 + f3 ? 0.5 * G * (u - f1 - f2) * (f1 + f2 + f3 - u) : 0;
    const b = w.b + w.side * (1 - Math.exp(-u * 1.6));
    return out.set(X(far, b), y + SMALL, Z(far, b));
  }
  function little(w: (typeof way)[number], R: number, out: THREE.Vector3) {
    if (R < w.leave) {
      const g = gone(R), u = Math.max(0, g - w.row), a = Math.min(GATE, w.a0 + u * THICK);
      return out.set(X(a, w.b0), F + SMALL + Math.max(0, w.row - g) * UP + sink(R), Z(a, w.b0));
    }
    if (R < w.at) {
      const a = GATE + run(R - w.leave), k = lin(GATE, w.stop, a), b = mix(w.b0, w.b, k * k * (3 - 2 * k));
      return out.set(X(a, b), slope(a) + SMALL, Z(a, b));
    }
    const u = R - w.at;
    if (w.stray) return off(w, u, out);
    const a = w.a - 0.3 * Math.exp((-u * w.v) / 0.3), deep = S + SMALL - w.y, down = Math.sqrt((2 * deep) / G);
    return out.set(X(a, w.b), u < down ? S + SMALL - 0.5 * G * u * u : w.y + 0.13 * Math.exp(-(u - down) * 11) * Math.abs(Math.sin((u - down) * 17)), Z(a, w.b));
  }
  const geo = mergeVertices(new THREE.IcosahedronGeometry(SMALL, 2)), glows = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
  geo.setAttribute("aGlow", glows);
  const many = new THREE.InstancedMesh(geo, lacquer("cream", { color: "#fff", roughness: 0.3, clearcoat: 0.8 }, { glow: "each", key: "domino" }), N), M = many.instanceMatrix.array as Float32Array, tints = TINTS.map(colour), spot = vec(0, 0, 0);
  many.castShadow = many.receiveShadow = true;
  many.frustumCulled = false;
  bay.add(many);
  for (let i = 0; i < N; i++) {
    many.setColorAt(i, tints[Math.floor(rand() * tints.length)]);
    M[i * 16] = M[i * 16 + 5] = M[i * 16 + 10] = M[i * 16 + 15] = 1;
  }

  // ---------- answering the pointer ----------
  const aimed = vec(0, 0, 0), hill = { x: 0, z: 0, high: 0 }, wave = { x: 0, z: 0, u: -1 };
  let shown = NaN;
  function spread(R: number) {
    const live = hill.high > 1e-3 || wave.u >= 0, key = R < T0 + 0.05 ? 0 : R >= END - 0.05 ? 1 : R;
    if (!live && key === shown) return;
    shown = live ? NaN : key;
    for (let i = 0; i < N; i++) {
      const w = way[i];
      little(w, R, spot);
      // The full stop lands, and the word answers from right to left.
      const since = R - HOME - 0.08, heard = since - Math.hypot(spot.x - dot.x, spot.z - dot.z) / 30;
      if (heard > 0 && heard < 0.44 && !w.stray) spot.y += (0.7 + 0.5 * w.skew) * 17 * heard * (0.44 - heard);
      if (live && !w.stray) {
        const d2 = (spot.x - hill.x) ** 2 + (spot.z - hill.z) ** 2;
        spot.y += hill.high * (0.7 + 0.6 * w.skew) * Math.exp(-d2 / 2.6);
        if (wave.u >= 0) {
          const u = wave.u - Math.hypot(spot.x - wave.x, spot.z - wave.z) / 19;
          if (u > 0 && u < 0.46) spot.y += (0.9 + w.skew) * 21 * u * (0.46 - u) * Math.exp(-wave.u * 0.35);
        }
      }
      M[i * 16 + 12] = spot.x;
      M[i * 16 + 13] = spot.y;
      M[i * 16 + 14] = spot.z;
      glows.array[i] = 0.62 * clamp((R - w.leave) * 5 + 0.12);
    }
    many.instanceMatrix.needsUpdate = glows.needsUpdate = true;
  }

  const TALLEST = F + HIGH + 0.6, shine = ["butter", "pink", "sky", "orange", "mint"].map((c, i) => ({ c: c as Colour, at: (i + 0.5) / 5, glow: { value: 0 } }));
  const reach = (k: number) => OPEN + when(mix(EDGE, END_A, k) - GATE);
  function set(R: number) {
    bay.position.y = -TALLEST * (1 - step(T0 + 0.05, T0 + WAIT + 0.1, R));
    tank.position.y = sink(R);
    coils.forEach((c) => (c.scale.y = LIFT + sink(R)));
    const u = R - OPEN + 0.04;
    gate.position.y = u > 0 ? Math.min(OPEN_AT + 0.1, 26 * u * u) + 0.12 * ring(u - 0.2, 7, 26) : 0;
    glowS.value = 0.16 * step(OPEN, OPEN + 1, R);
    shine.forEach((s) => (s.glow.value = 0.95 * step(0, 0.8, R - reach(tall ? 0.7 : s.at))));
    spread(R);
  }

  // ---------- the camera ----------
  const at = (t: number, x: number, y: number, z: number, height: number, pitch: number, fov: number, yaw: number, room = 0) => {
    const w = world(x, y, z);
    return see(t, [w.x, w.y, w.z], height, pitch, fov, turned + yaw, 0, room);
  };
  const len = x1 - BACK, mid = (x1 + BACK) / 2;
  const shots = tall
    ? [
        at(GO - 0.1, 3, 4, 1.4, 20, 0.36, 34, 0.12),
        at(OPEN, 7, 1, 4, 26, 0.52, 34, 0.1),
        at(OPEN + 1.3, 13, 0, 10, 43, 0.74, 34, 0.04),
        at(EMPTY, 14.7, 0, 14, 56, 0.92, 32, 0),
        at(HOME - 0.2, MID, 0, 16.5, 61, 1.02, 30, 0, 0.35),
        at(END - 0.4, MID, 0, 18, 63, 1.05, 30, 0, 0.35),
        at(END, MID, 0, 18, 63, 1.05, 30, 0, 0.35),
      ]
    : [
        at(GO - 0.1, 2.6, 5.2, 0, 15, 0.26, 34, 0.12),
        at(OPEN, 4.6, 3.6, 0, 14.5, 0.32, 34, 0.42),
        at(OPEN + 0.9, 9, 2, 0, 16, 0.42, 34, 0.5),
        at(OPEN + 2.4, len * 0.42, 0.8, 0.5, 23, 0.58, 34, 0.3),
        at(EMPTY + 0.6, len * 0.6, 0.4, 1, 30, 0.76, 32, 0.12),
        at(HOME - 0.3, mid + 0.6, 0, 2.6, (len + 4.6) / 1.72, 0.94, 30, 0),
        at(END - 0.4, mid - 0.5, 0, 4.8, (len + 7.4) / 1.72, 1.0, 30, 0),
        at(END, mid - 0.5, 0, 4.8, (len + 7.4) / 1.72, 1.0, 30, 0),
      ];

  // An unseen lid over the letters catches the pointer.
  const lid = put(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ visible: false }), bay, (x0 + x1) / 2, S + 0.1, (z0 + z1) / 2);
  lid.castShadow = lid.receiveShadow = false;
  let began = -1;
  return {
    root, set, tape, seen, shots,
    score: [[HIT, "thud"], [OPEN, "steel", 0.6], ...way.filter((_, i) => i % 9 === 0).map((w): Hit => [w.at, "glass", 0.55]), [HOME, "bell", 0.8], [HOME + 0.5, "cup"]],
    landed: world(p.x, 0, p.z),
    tipping: (R) => 1.62 * clamp((R - T0 - WAIT) / (TIP * 1.15)) ** 2,
    events: { START: T0, LAND: HIT, SHOW: EMPTY + 0.4, CLEAR: OPEN + 2.3, OPEN, EMPTY, HOME, CUPPED: HOME + 0.5, END },
    lamps: shine.map((s) => {
      const w = tall ? world(mix(x0, x1, s.at), 0, z1 + 1.5) : world(mix(x0, x1, s.at), 0, z1 + 1.6);
      return { x: w.x, y: 0, z: w.z, colour: colour(s.c), glow: s.glow };
    }),
    touch: {
      things: [lid],
      pick(hit) {
        bay.worldToLocal(aimed.copy(hit.point));
        return 0;
      },
      hover(i, dt) {
        const k = 1 - Math.exp(-dt * 9), want = i < 0 ? 0 : 0.55;
        if (hill.high < 0.01 && want) [hill.x, hill.z] = [aimed.x, aimed.z];
        const dx = (aimed.x - hill.x) * k, dz = (aimed.z - hill.z) * k, dh = (want - hill.high) * k;
        hill.x += dx;
        hill.z += dz;
        hill.high = want || hill.high > 2e-3 ? hill.high + dh : 0;
        return Math.abs(dx) + Math.abs(dz) + Math.abs(dh) > 1e-4;
      },
      poke(_, u) {
        if (began < 0 || u < began) [wave.x, wave.z] = [aimed.x, aimed.z];
        began = wave.u = u;
        if (u < 3.4) return true;
        began = wave.u = -1;
        return false;
      },
    },
    dispose() {
      root.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        if (!isShared(o.material)) o.material.dispose();
      });
    },
  };
}
