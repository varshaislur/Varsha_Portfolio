import * as THREE from "three";
import { sky } from "../there";
import { BALL, type Mirrored } from "./ball";
import type { Chapter } from "./chapter";
import { clamp, mix, ring, rng, step } from "./maths";
import { G, inCup, makeBowl } from "./name";
import { block, box, chrome, fall, fuse, group, isShared, paint, put, railSteel, railway, rod, solid, vec } from "./parts";
import { LIFT } from "./pushes";
import { colour, lacquer } from "./set";
import { see } from "./shots";
import { Dial, Tape } from "./tape";
import * as toys from "./toys";
import { track } from "./track";
import { row } from "./score";

const UPTO = 0.95, TIP = 0.42; // seconds the pole takes to lift the bowl, and the bowl to tip over
const QUAY = 1.75, FM = 17; // the Mumbai table: how high it is and where it starts
const RAIL = 0.35, PLATEAU = 5.4; // the top of the rails by the sea, and the height of the Pune table
const CUP = 1.2; // the bowl on the wagon, above the rails
const pop = (u: number) => (u <= 0 ? 0 : 1 - Math.exp(-7.5 * u) * Math.cos(8 * u));

export interface Places extends Chapter {
  goal: THREE.Vector3;
  dir: 1 | -1;
}

/** A taxi in Mumbai starts a chain that sends off a train. It carries the ball up through the hills to Pune. */
export function buildPlaces(tall: boolean, before: Chapter): Places {
  const { goal: cup0, dir } = before as Chapter & { goal: THREE.Vector3; dir: 1 | -1 }, T0 = before.events.END, dt = Tape.dt;
  const root = new THREE.Group(), seen: Mirrored[] = [];
  /** `f` along the run, `r` to the right when the camera is behind the ball. */
  const W = (f: number, y: number, r = 0) => vec(cup0.x + dir * f, y, cup0.z + dir * r);
  const facing = (parent: THREE.Object3D, f: number, y: number, r = 0) => {
    const p = W(f, y, r), g = group(parent, p.x, p.y, p.z);
    if (dir < 0) g.rotation.y = Math.PI;
    return g;
  };
  // A wide screen sees the scene from the side, a phone from behind.
  const read = tall ? -Math.PI / 2 + 0.1 : 0;

  // ---------- up on the pole and down to Mumbai ----------
  const tape = new Tape(T0, BALL), low = inCup(cup0), lift = (R: number) => LIFT * step(0, UPTO, R - T0), TOP = T0 + UPTO, GO = TOP + TIP;
  while (tape.t < GO) tape.add(vec(low.x, low.y + lift(tape.t), low.z), undefined, 0);
  const high = low.y + LIFT, road = QUAY + BALL, along = (p: THREE.Vector3) => dir * (p.x - cup0.x);
  const ramp = track([W(0, high), W(0.45, high - 0.03), W(1.2, high - 0.3), W(4, high - 1.7), W(8, 4.9), W(12, 3.2), W(15, road + 0.18), W(FM + 0.4, road), W(FM + 2.2, road), W(FM + 4, road)], { t0: GO, v0: 4.4, g: 34, finish: 12.5 });
  const p = vec(0, 0, 0), TAXI = FM + 3.6;
  let a = 0;
  while (along(ramp.P[a]) < 1.1) a++;
  let b = a;
  while (along(ramp.P[b]) < FM - 0.1) b++;
  const bay = group(root); // everything in Mumbai: it comes up out of the sea while the ball goes up
  railway(ramp, bay, { from: a, to: b, every: 1, ground: () => 0, pick: (q) => Math.abs(along(q) - 13.1) < 0.45 });
  const LAND = ramp.when((q) => along(q) > FM + 0.4), HIT = ramp.when((q) => along(q) >= TAXI - 0.1 - BALL);
  while (tape.t < HIT) tape.add(ramp.pos(tape.t, p));

  // ---------- the Mumbai table ----------
  // Wide where the taxi stands, and then narrow, with the train beside it.
  const END1 = FM + 23, END2 = FM + 39, NEAR = 3.6, SIDE = -2.1, FAR = -10.8, home = facing(bay, 0, 0);
  const edge = new THREE.Shape(), corner = 1.6;
  edge.moveTo(FM + corner, NEAR).lineTo(END1 - 0.6, NEAR).quadraticCurveTo(END1, NEAR, END1, NEAR - 0.6).lineTo(END1, SIDE).lineTo(END2 - 0.8, SIDE).quadraticCurveTo(END2, SIDE, END2, SIDE - 0.8);
  edge.lineTo(END2, FAR + corner).quadraticCurveTo(END2, FAR, END2 - corner, FAR).lineTo(FM + corner, FAR).quadraticCurveTo(FM, FAR, FM, FAR + corner).lineTo(FM, NEAR - corner).quadraticCurveTo(FM, NEAR, FM + corner, NEAR);
  put(solid(edge, -QUAY, 0, 0.14, 12).rotateX(Math.PI / 2), paint("cream", { roughness: 0.45, clearcoat: 0 }), home);
  put(block(END1 - FM - 0.5, 0.06, 2.7, 0.02), paint("ink", { roughness: 0.5, clearcoat: 0 }), home, (END1 + FM) / 2, QUAY + 0.005, 0).castShadow = false;
  for (let f = FM + 1.4; f < END1 - 0.6; f += 2.2) put(block(1.1, 0.02, 0.13, 0.008), paint("cream", { roughness: 0.8, clearcoat: 0 }), home, f, QUAY + 0.04, 1.02).castShadow = false;
  fuse(home);
  seen.push(box(home, (FM + END1) / 2, QUAY / 2, (NEAR + FAR) / 2, END1 - FM, QUAY, NEAR - FAR, colour("cream")), box(home, (END1 + END2) / 2, QUAY / 2, (SIDE + FAR) / 2, END2 - END1, QUAY, SIDE - FAR, colour("cream")));

  // ---------- the chain ----------
  const glow = { taxi: { value: 0 }, bus: { value: 0 }, sign: { value: 0 }, sign2: { value: 0 }, stop: { value: 1.6 }, go: { value: 0 }, train: { value: 0 }, sun: { value: 0 }, cloth: { value: 0 } };
  // The taxi swerves to the tea stall.
  const ASIDE = -5.7, cab0 = TAXI + 2.8, cab1 = cab0 + 7.9, cab = facing(bay, 0, QUAY), taxi = toys.taxi(cab, glow.taxi), DRIVE = 1.12;
  const swerve: THREE.Vector2[] = [], far: number[] = [0];
  for (let i = 0; i <= 60; i++) {
    const u = i / 60;
    swerve.push(new THREE.Vector2(mix(cab0, cab1, u), ASIDE * step(0.02, 0.98, u)));
    if (i) far.push(far[i - 1] + swerve[i].distanceTo(swerve[i - 1]));
  }
  const NUDGED = HIT + DRIVE, nose = cab1 + 2.9;
  seen.push(box(taxi, 0, 1.4, 0, 5.4, 1.9, 2.2, colour("gold"), 0, glow.taxi));
  // Four glasses of cutting chai knock into each other.
  const STEP = 1.62, GAP = STEP - 1.29, SLIDE = 0.075, glasses = Array.from({ length: 4 }, (_, i) => {
    const x = nose + 0.12 + 0.645 + i * STEP, holder = facing(bay, 0, QUAY, ASIDE), g = toys.chai(holder);
    g.g.position.x = x;
    return { ...g, x, T: NUDGED + i * SLIDE };
  });
  // The dabba falls on the bus.
  const lunch0 = glasses[3].x + 0.645 + GAP + 2.1, PUSHED = NUDGED + 4 * SLIDE, lunch = facing(bay, lunch0, QUAY, ASIDE), tin = toys.dabba(lunch), drop = fall(4.4, 1.5, 0.22);
  const tail = lunch0 + 2.2;
  let touch = 0;
  while (Math.sin(drop.at(touch)) * 4.1 < 2.2) touch += dt;
  const SHOVED = PUSHED + touch, ROLL = 0.92, FORTH = 2.9, bus0 = tail + 4.05, wheels = facing(bay, 0, QUAY, -6), bus = toys.bus(wheels, glow.bus);
  seen.push(box(bus, 0, 3.2, 0, 8, 5.3, 2.7, colour("red"), 0, glow.bus));
  // The bus bumps the signal, and the arm falls.
  const BELL = SHOVED + ROLL, post = facing(bay, bus0 + 4.05 + FORTH + 0.45, QUAY, -5.2), mast = toys.signal(post, glow.stop, glow.go);
  mast.g.rotation.y = read;
  const CLEARED = BELL + 0.34;

  // Lamps along the sea front.
  const LAMPS = 8, lampAt = (i: number) => FM + 1.7 + i * 2.75, bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.27, 20, 14), lacquer("butter", {}, { glow: "each" }), LAMPS), lit = new THREE.InstancedBufferAttribute(new Float32Array(LAMPS), 1), front = facing(bay, 0, 0);
  bulbs.geometry.setAttribute("aGlow", lit);
  bulbs.castShadow = true;
  bulbs.frustumCulled = false;
  const poles = group(front);
  for (let i = 0; i < LAMPS; i++) {
    bulbs.setMatrixAt(i, new THREE.Matrix4().makeTranslation(lampAt(i), QUAY + 2.05, NEAR - 0.55));
    put(rod(0.06, 1.9), chrome, poles, lampAt(i), QUAY + 0.95, NEAR - 0.55);
    put(rod(0.2, 0.08), paint("ink"), poles, lampAt(i), QUAY + 0.04, NEAR - 0.55);
  }
  fuse(poles);
  front.add(bulbs);

  const sign = facing(bay, FM + 14.6, QUAY, FAR + 0.75), name1 = toys.board(sign, "MUMBAI", tall ? 1.24 : 2.4, glow.sign, tall ? 0.6 : 3.1);
  name1.g.rotation.y = read;
  if (tall) sign.position.copy(W(FM + 1.7, QUAY, -6.1));

  // ---------- the ball rolls on and drops into the wagon ----------
  let f = TAXI - 0.1 - BALL, v = 10.6;
  while (f < END1) {
    tape.add(W(f, road));
    v += (7.6 - v) * dt * 1.6;
    f += v * dt;
  }
  const rest = RAIL + CUP + BALL - 0.86, drops = Math.sqrt((2 * (road - rest)) / G), cupF = END1 + v * drops, OFF = tape.t;
  for (; tape.t < OFF + drops; ) {
    const u = tape.t - OFF;
    tape.add(W(END1 + v * u, road - (G / 2) * u * u));
  }
  const DROPPED = tape.t, LEAVE = Math.max(CLEARED, DROPPED + 0.55);

  // ---------- the line through the hills ----------
  const S0 = END1 + 0.2, BEND = 54.6, RAD = 10, pts: [number, number][] = [];
  for (let q = S0 - 1; q < BEND; q += 2.6) pts.push([q, 0]);
  for (let i = 0; i <= 12; i++) pts.push([BEND + RAD * Math.sin((i / 12) * Math.PI), -RAD + RAD * Math.cos((i / 12) * Math.PI)]);
  for (let q = BEND - 2.6; q > 21.4; q -= 2.6) pts.push([q, -RAD * 2]);
  let run = 0;
  const line = track(pts.map(([x, r], i) => {
    if (i) run += Math.hypot(x - pts[i - 1][0], r - pts[i - 1][1]);
    return W(x, RAIL + PLATEAU * step(15, 53, run), r);
  }), { v0: 12, bank: 0 });
  const spot = (s: number, out = vec(0, 0, 0)) => {
    const x = clamp(s / line.ds, 0, line.n - 1.001), i = Math.floor(x);
    return out.copy(line.P[i]).lerp(line.P[i + 1], x - i);
  };
  const where = (test: (q: THREE.Vector3) => boolean, from = 0) => {
    let i = from;
    while (i < line.n && !test(line.P[i])) i++;
    return i * line.ds;
  };
  // The wagon is last. It waits under the end of the road and stops under the umbrella.
  const COACH = 4.6, ENGINE = 9.75, NOSE = 12.4, sA = where((q) => along(q) >= cupF), STOP = 23.4, sB = where((q) => along(q) <= STOP && dir * (q.z - cup0.z) < -RAD, 200) - NOSE, trip = sB - sA;
  // Gathers speed, holds it, brakes.
  const TRIP = trip / 12.6, went = new Dial(0);
  let sum = 0;
  const speed = (u: number) => step(0, 0.3, u) * (1 - step(0.72, 1.02, u)) + 0.02;
  for (let i = 0; i <= TRIP / dt; i++) {
    went.add(sum);
    sum += speed((i * dt) / TRIP);
  }
  const whole = went.v[went.v.length - 1], ARRIVE = LEAVE + TRIP;
  const wagonAt = (R: number) => sA + (R <= LEAVE ? 0.05 * ring(R - DROPPED, 6, 22) : (trip * went.at(Math.min(TRIP, R - LEAVE))) / whole - 0.32 * ring(R - ARRIVE, 5, 15));
  /** When the train's middle passes a place on the line. */
  const passes = (s: number) => {
    let lo = LEAVE, hi = ARRIVE;
    for (let i = 0; i < 26; i++) {
      const m = (lo + hi) / 2;
      if (wagonAt(m) + ENGINE < s) lo = m;
      else hi = m;
    }
    return (lo + hi) / 2;
  };

  // The far half of the line comes up with the hills.
  const tracks = group(root), tracks2 = group(root), HALF = Math.round(where((q) => dir * (q.z - cup0.z) < -RAD) / line.ds / 4) * 4;
  for (const [parent, i0, i1] of [[tracks, 0, HALF], [tracks2, HALF, line.n]] as const)
    for (const side of [0.84, -0.84]) {
      const g = line.rail(side, 0.08, 0.085, 8, 4, i0, i1), when = g.attributes.aWhen;
      for (let i = 0; i < when.count; i++) when.setX(i, passes(Math.min(line.n, i0 + Math.floor(i / 9) * 4) * line.ds));
      const m = put(g, railSteel, parent);
      m.frustumCulled = false;
      m.userData.apart = true;
    }
  const ties = Math.floor(line.L / 0.95), M = new THREE.Matrix4(), HILLS = [[62.2, -17.3, 7], [57.6, -10.4, 2.5]] as const;
  const inside = (x: number, r: number) => HILLS.some(([hf, hr, w]) => Math.hypot(x - hf, r - hr) < w * 0.85) || (r < -14.6 && x < 40.4);
  for (let i = 0; i < ties; i++) {
    const q = Math.min(line.n, Math.round((i * 0.95 + 0.3) / line.ds)), on = q < HALF ? tracks : tracks2, c = line.P[q].clone().addScaledVector(line.N[q], -0.22), x = along(c), r = dir * (c.z - cup0.z);
    const tie = put(new THREE.BoxGeometry(0.34, 0.12, 2.35), paint("ink"), on);
    tie.applyMatrix4(M.makeBasis(line.T[q], line.N[q], line.B[q]).setPosition(c));
    if (i % 3 || c.y < 0.7 || inside(x, r)) continue;
    // A viaduct: two legs and a beam.
    for (const side of [-0.8, 0.8]) put(rod(0.2, c.y, 0.14), paint("cream"), on, c.x + line.B[q].x * side, c.y / 2, c.z + line.B[q].z * side);
    const beam = put(block(0.4, 0.26, 2.5, 0.08), paint("cream"), on, c.x, c.y - 0.16, c.z);
    beam.rotation.y = -Math.atan2(line.T[q].z, line.T[q].x);
  }
  fuse(tracks);
  fuse(tracks2);

  // ---------- the train ----------
  const cars = toys.train(root, glow.train), bowlOn = makeBowl(cars.wagon, vec(0, CUP, 0));
  put(new THREE.TorusGeometry(1.02, 0.05, 10, 40, Math.PI).rotateY(Math.PI / 2).scale(1, 1.32, 1), chrome, bowlOn);
  seen.push(box(cars.coach, 0, 2.1, 0, 4.6, 2.6, 2.1, colour("cream"), 0, glow.train), box(cars.engine, 0, 2, 0, 4.9, 2, 2, colour("cobalt")));
  const A = vec(0, 0, 0), B = vec(0, 0, 0), X = vec(0, 0, 0), Y = vec(0, 0, 0), Z = vec(0, 0, 0), UP = vec(0, 1, 0);
  function place(g: THREE.Object3D, s: number, half = 1.35) {
    spot(s + half, A);
    spot(s - half, B);
    X.subVectors(A, B).normalize();
    Z.crossVectors(X, UP).normalize();
    Y.crossVectors(Z, X);
    g.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z));
    g.position.addVectors(A, B).multiplyScalar(0.5);
  }

  // Steam: a puff every few moments, which grows, floats up and shrinks away.
  const puffs: { t: number; at: THREE.Vector3; size: number }[] = [], rand = rng(11);
  for (let t = LEAVE + 0.05; t < ARRIVE - 0.6; t += 0.105) {
    place(cars.engine, wagonAt(t) + ENGINE);
    cars.engine.updateMatrix();
    const at = vec(1.95, 3.9, 0).applyMatrix4(cars.engine.matrix);
    if (Math.hypot(along(at) - HILLS[0][0], dir * (at.z - cup0.z) - HILLS[0][1]) > 6.4) puffs.push({ t, at: at.add(vec((rand() - 0.5) * 0.4, 0, (rand() - 0.5) * 0.4)), size: 0.75 + rand() * 0.5 });
  }
  const steam = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 12), paint("cream", { roughness: 0.9, clearcoat: 0 }), puffs.length);
  steam.castShadow = true;
  steam.frustumCulled = false;
  root.add(steam);

  // ---------- the hills ----------
  /** Layers that come up one after the other as the train gets near. */
  const rising: { g: THREE.Object3D; T: number; deep: number }[] = [];
  const grow = (x: number, r: number, wide: number, levels: number, layer: number, seed: number, T: number, o = {}) => {
    const at = facing(root, x, 0, r), all = toys.hill(at, wide, levels, layer, seed, o);
    all.forEach((g, k) => rising.push({ g, T: T + k * 0.075, deep: (k + 1) * layer + 0.4 }));
    return all;
  };
  const T1 = LEAVE + 0.35;
  rising.push({ g: tracks2, T: T1 + 0.2, deep: 8 });
  grow(HILLS[0][0], HILLS[0][1], HILLS[0][2] * 1.1, 7, 1.5, 1.3, T1 + 0.3);
  grow(HILLS[1][0], HILLS[1][1], HILLS[1][2] * 1.1, 4, 1.05, 4, T1);
  grow(70.4, -6.5, 4.2, 4, 1.25, 2.2, T1 + 0.15);
  grow(52, -29.5, 6.4, 5, 1.45, 5.1, T1 + 0.75);
  grow(69.5, -26.5, 5.4, 5, 1.3, 0.4, T1 + 0.5);
  const PUNE = 29.6, up = passes(where((q) => dir * (q.z - cup0.z) < -RAD * 1.72)) - 0.2, ground = grow(PUNE, -21.4, 9.3, 4, PLATEAU / 4, 2.9, up, { flatTop: 0.1, long: 1.22, paints: ["#c9532c", "#e8743c", "#f79a55", "#ffcf8a"] });
  // The tunnel through the first of them.
  const crosses = (from: number, way: number) => {
    let i = from;
    while (i > 0 && i < line.n && Math.hypot(along(line.P[i]) - HILLS[0][0], dir * (line.P[i].z - cup0.z) - HILLS[0][1]) < 6.15) i += way;
    return i;
  };
  const middle = Math.round(where((q) => Math.hypot(along(q) - HILLS[0][0], dir * (q.z - cup0.z) - HILLS[0][1]) < 1.2) / line.ds);
  for (const way of [-1, 1]) {
    const i = crosses(middle, way), q = line.P[i], g = group(root, q.x, q.y - 0.1, q.z), inner = toys.mouth(g);
    g.rotation.y = -Math.atan2(line.T[i].z * way, line.T[i].x * way);
    inner.position.x = -0.6;
    rising.push({ g: inner, T: T1 + 0.62, deep: 10 });
  }

  // ---------- Pune ----------
  const table2 = ground[3], stand = facing(root, 0, 0), kerb = group(table2);
  kerb.position.set(0, PLATEAU, 0);
  const name2 = toys.board(kerb, "PUNE", tall ? 1.4 : 2.7, glow.sign2, tall ? 0.7 : 2.5);
  name2.g.position.set(tall ? -6.2 : -5.9, 0, tall ? -3.9 : -4.4);
  name2.g.rotation.y = read;
  // Buffers at the end of the line.
  const stops = group(kerb, STOP - 0.5 - PUNE, 0, 1.4);
  put(block(0.4, 0.5, 2.6, 0.12), paint("red"), stops, 0, 1.3, 0);
  for (const z of [-0.85, 0.85]) {
    put(block(0.3, 1.5, 0.3, 0.06), paint("ink"), stops, -0.1, 0.75, z);
    put(rod(0.2, 0.34).rotateZ(Math.PI / 2), chrome, stops, 0.32, 1.3, z);
  }
  fuse(stops);
  // The umbrella hangs folded from a stand, and the handle of the bowl runs into its hook.
  const cupB = sB, hang = spot(cupB), HOOK = RAIL + PLATEAU + CUP + 1.3, SHAFT = 5.6, brolly = group(root, hang.x, 0, hang.z);
  if (dir < 0) brolly.rotation.y = Math.PI;
  const rain = toys.umbrella(brolly, glow.cloth, { high: SHAFT });
  const hook = along(hang), arm = group(stand);
  put(rod(0.11, HOOK + SHAFT + 0.7 - PLATEAU), chrome, arm, hook - 0.3, (HOOK + SHAFT + 0.7 + PLATEAU) / 2, -RAD * 2 - 2.6);
  put(rod(0.09, 2.6).rotateX(Math.PI / 2), chrome, arm, hook - 0.3, HOOK + SHAFT + 0.62, -RAD * 2 - 1.3);
  put(rod(0.42, 0.14, 0.36), paint("ink"), arm, hook - 0.3, PLATEAU + 0.07, -RAD * 2 - 2.6);
  fuse(arm);
  rising.push({ g: arm, T: up + 0.3, deep: 16 }, { g: brolly, T: up + 0.3, deep: 16 });
  const OPEN = ARRIVE + 0.2, open = (R: number) => (R <= OPEN ? 0 : 1 - Math.exp(-(R - OPEN) * 6) * Math.cos((R - OPEN) * 10.5));

  // It rains until the umbrella is up, and a little longer.
  const DROPS = 130, from = OPEN - 0.75, showers = Array.from({ length: DROPS }, () => {
    const x = PUNE + (rand() - 0.5) * 24, r = -20.6 + (rand() - 0.5) * 14, under = Math.hypot(x - hook, r + RAD * 2) < 4.1;
    return { p: W(x, 0, r), t: from + rand() * 1.75, end: under ? HOOK + SHAFT - 0.7 : Math.hypot((x - PUNE) / 1.22, r + 21.4) < 8.4 ? PLATEAU : 0 };
  });
  const drizzle = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.06, 1.1, 4, 8), lacquer("sky", { roughness: 0.1 }, { glow: glow.cloth }), DROPS);
  drizzle.frustumCulled = false;
  root.add(drizzle);

  // ---------- the sun, where it is at this hour ----------
  const heaven = toys.heaven(root, glow.sun);
  if (tall) heaven.g.rotation.y = dir * read;
  function shine(R: number) {
    const { day, u } = sky(), rise = pop(R - T1 - 0.5), arc = Math.sin(u * Math.PI), at = tall ? W(71 + arc * 5, 0, mix(4, -26, u)) : W(mix(68, 21, u), 0, -33), y = 3.6 + arc * 8.5;
    heaven.sun.visible = day;
    heaven.moon.visible = !day;
    heaven.g.position.set(at.x, y - (y + 4) * (1 - rise), at.z);
    heaven.pole.position.set(at.x, 0, at.z - 0.1);
    heaven.pole.scale.y = Math.max(0.001, heaven.g.position.y - 2);
    glow.sun.value = 1.1 * clamp(rise);
  }

  // ---------- the ball goes by train ----------
  const carried = vec(0, 0, 0);
  const inWagon = (R: number, out: THREE.Vector3) => {
    place(cars.wagon, wagonAt(R));
    cars.wagon.updateMatrix();
    // It rolls about in the bowl when it drops in, when the train leaves and when it stops.
    const slip = 0.3 * ring(R - DROPPED, 4, 11) - 0.16 * ring(R - LEAVE, 1.6, 7) + 0.24 * ring(R - ARRIVE, 2.4, 10);
    return out.set(slip, CUP + BALL - 0.86 + slip * slip * 0.7, 0).applyMatrix4(cars.wagon.matrix);
  };
  const END = ARRIVE + 2.5;
  while (tape.t < END) tape.add(inWagon(tape.t, carried), undefined, tape.t < LEAVE ? 1 : 0);

  // ---------- at any moment ----------
  const lamp = (R: number, T: number, much = 1) => (R <= T ? 0 : much * (1 - Math.exp(-(R - T) * 9)));
  const poked = { i: -1, u: 0 }, hopping = (i: number, u = poked.u) => (poked.i === i ? Math.max(0, Math.sin(u * 13)) * Math.exp(-u * 4.2) : 0), DEEP = 13, raised = new Float32Array(THINGS.length);
  const q = vec(0, 0, 0), one = vec(1, 1, 1), size = vec(0, 0, 0), turn = new THREE.Quaternion();
  function set(R: number) {
    const bayUp = (1 - clamp((R - T0 - 0.05) / (UPTO + 0.1))) ** 2.6;
    bay.position.y = -DEEP * bayUp;
    tracks.position.y = -DEEP * bayUp;

    // taxi
    const x = clamp((R - HIT) / DRIVE), s = far[60] * (1.55 * x - 0.55 * x * x);
    let i = 0;
    while (i < 59 && far[i + 1] < s) i++;
    const w = (s - far[i]) / (far[i + 1] - far[i]), here = swerve[i], next = swerve[i + 1], bump = ring(R - HIT, 5, 16);
    taxi.position.set(mix(here.x, next.x, w), 0.55 * hopping(0) + raised[0] * 0.35, mix(here.y, next.y, w));
    taxi.rotation.set(0.06 * Math.sin(x * Math.PI * 2) * (1 - x), -Math.atan2(next.y - here.y, next.x - here.x) * (x < 1 ? 1 : 0), 0.055 * bump - 0.05 * ring(R - NUDGED, 5, 15));
    glow.taxi.value = lamp(R, HIT, 1.1) + raised[0] * 0.5;

    // tea
    glasses.forEach((g, k) => {
      const u = clamp((R - g.T) / SLIDE);
      g.g.position.x = g.x + (k ? GAP : GAP * 0.4) * u + (k ? 0 : 0);
      g.g.rotation.z = 0.11 * ring(R - g.T - SLIDE, 4.5, 17) + (poked.i === 1 ? 0.16 * ring(poked.u - k * 0.09, 4, 16) : 0);
      g.g.position.y = raised[1] * 0.35;
    });
    tin.rotation.z = -drop.at(R - PUSHED);
    tin.position.y = 0.55 * hopping(2) + raised[2] * 0.35;

    // bus and signal
    const y = clamp((R - SHOVED) / ROLL);
    bus.position.set(bus0 + FORTH * (1.6 * y - 0.6 * y * y), 0.5 * hopping(3) + raised[3] * 0.35, 0);
    bus.rotation.z = 0.02 * ring(R - SHOVED, 3, 12) - 0.035 * ring(R - BELL, 3.4, 12);
    glow.bus.value = lamp(R, SHOVED, 1) + raised[3] * 0.4;
    const falls = R <= BELL ? 0 : 1 - Math.exp(-(R - BELL) * 8) * Math.cos((R - BELL) * 15);
    mast.arm.rotation.z = -0.82 * falls;
    mast.g.rotation.z = -0.05 * ring(R - BELL, 3.5, 17);
    glow.stop.value = 1.7 * (1 - clamp((R - BELL) / 0.2));
    glow.go.value = 1.7 * clamp((R - BELL - 0.1) / 0.2);
    glow.sign.value = lamp(R, HIT + 0.15, 0.75);
    glow.sign2.value = lamp(R, ARRIVE - 0.7, 0.75);
    for (let k = 0; k < LAMPS; k++) lit.array[k] = lamp(R, passed[k], 1.5);
    lit.needsUpdate = true;

    // train
    const at = wagonAt(R), whistle = 0.3 * hopping(4) + raised[4] * 0.3;
    place(cars.wagon, at);
    place(cars.coach, at + COACH);
    place(cars.engine, at + ENGINE);
    cars.engine.position.y += whistle;
    cars.coach.position.y += whistle;
    bowlOn.rotation.x = 0;
    cars.rods.forEach((rod, k) => rod.position.set(0.18 * Math.cos(at / 0.54 + k * 1.6) - 0.1, 0.54 - 0.18 * Math.sin(at / 0.54 + k * 1.6), rod.position.z));
    glow.train.value = lamp(R, CLEARED - 0.2, 1.2);
    cars.engine.visible = cars.coach.visible = cars.wagon.visible = bayUp === 0 || R > T0 + 0.2;
    if (bayUp > 0) for (const c of [cars.engine, cars.coach, cars.wagon]) c.position.y -= DEEP * bayUp;
    puffs.forEach((c, k) => {
      const u = (R - c.t) / 1.9, r = u <= 0 || u >= 1 ? 0 : c.size * Math.min(1, u * 6) ** 0.6 * (0.55 + u * 0.7) * (1 - step(0.55, 1, u));
      steam.setMatrixAt(k, M.compose(q.copy(c.at).setY(c.at.y + 2.6 * (1 - Math.exp(-Math.max(0, u) * 2))), turn.identity(), size.setScalar(Math.max(1e-4, r))));
    });
    steam.instanceMatrix.needsUpdate = true;

    // hills
    for (const x of rising) {
      const u = pop(R - x.T);
      x.g.position.y = -x.deep * (1 - u) + (x.g === brolly ? HOOK : 0);
      x.g.visible = u > 0;
    }
    brolly.rotation.y = (dir < 0 ? Math.PI : 0) + (poked.i === 5 ? Math.PI * 2 * step(0, 1.3, poked.u) : 0);
    brolly.position.y += raised[5] * 0.4;
    rain.open(open(R));
    glow.cloth.value = lamp(R, OPEN, 0.55) + raised[5] * 0.3;
    showers.forEach((d, k) => {
      const u = R - d.t, h = 30 - 34 * u;
      drizzle.setMatrixAt(k, u <= 0 || h < d.end + 0.5 ? M.makeScale(0, 0, 0) : M.compose(q.copy(d.p).setY(h), turn.identity(), one));
    });
    drizzle.instanceMatrix.needsUpdate = true;
    drizzle.visible = R > from && R < from + 3;
    shine(R);
    heaven.g.position.y += raised[6] * 0.5 + 0.6 * hopping(6);
  }
  const passed = Array.from({ length: LAMPS }, (_, k) => {
    for (let t = LAND; t < DROPPED; t += dt * 4) if (along(tape.at(t, q)) >= lampAt(k)) return t;
    return DROPPED;
  });

  // ---------- the camera ----------
  const back = -Math.PI / 2;
  const at = (t: number, x: number, y: number, r: number, height: number, pitch: number, fov: number, yaw: number, room = 0) => see(t, [cup0.x + dir * x, y, cup0.z + dir * r], height, pitch, fov, dir * yaw, 0, room);
  const shots = tall
    ? [
        at(TOP - 0.1, 0.5, 6.5, 0, 25, 0.5, 34, back),
        at(LAND, FM + 1, 2.5, -1, 25, 0.62, 34, back + 0.1),
        at(NUDGED, FM + 12.5, 2.5, -3.6, 25, 0.62, 34, back + 0.3),
        at(BELL, FM + 26, 2.5, -4, 30, 0.6, 34, back + 0.35),
        at(LEAVE + 1.1, 47, 2, -3, 34, 0.62, 34, back + 0.3),
        at(mix(LEAVE, ARRIVE, 0.5), 57, 4, -9, 38, 0.66, 34, back + 0.2),
        at(mix(LEAVE, ARRIVE, 0.78), 46, 6, -17, 35, 0.62, 34, back + 0.5),
        at(ARRIVE + 0.3, 33.5, 8.6, -19.5, 29, 0.42, 34, back + 0.85),
        at(END - 0.7, 41.5, 0, -13, 65, 0.8, 30, back + 0.1, 0.5),
        at(END, 41.5, 0, -13, 65.5, 0.8, 30, back + 0.1, 0.5),
      ]
    : [
        at(TOP - 0.1, 1.5, 6.5, 0, 23, 0.44, 34, back + 0.55),
        at(LAND, FM + 1, 2.6, -1, 17, 0.42, 34, back + 0.8),
        at(NUDGED, FM + 13, 2.7, -3.4, 15.5, 0.4, 34, back + 1.2),
        at(SHOVED, FM + 21, 3, -4, 16, 0.36, 34, back + 1.42),
        at(BELL + 0.1, FM + 28.5, 3.2, -4, 18, 0.36, 34, back + 1.5),
        at(LEAVE + 1.2, 52, 3.6, -5, 22, 0.42, 34, back + 1.62),
        at(mix(LEAVE, ARRIVE, 0.52), 57, 5, -11, 28, 0.48, 34, back + 1.72),
        at(mix(LEAVE, ARRIVE, 0.78), 48, 7, -18, 24, 0.42, 34, back + 1.6),
        at(ARRIVE + 0.25, 34, 9.2, -20, 18.5, 0.34, 34, back + 1.5),
        at(END - 0.8, 43.5, 3.4, -9, 40, 0.5, 30, 0),
        at(END, 43.5, 3.4, -9, 40.4, 0.5, 30, 0),
      ];

  // ---------- things to point at ----------
  const hit = (parent: THREE.Object3D, w: number, h: number, d: number, x = 0, y = h / 2, z = 0) => {
    const m = put(new THREE.BoxGeometry(w, h, d), paint("ink"), parent, x, y, z);
    m.visible = false;
    return m;
  };
  const tray = facing(bay, (glasses[0].x + glasses[3].x) / 2, QUAY, ASIDE);
  const boxes = [
    [hit(taxi, 5.8, 2.9, 2.6)], [hit(tray, STEP * 4, 2.3, 1.6)], [hit(tin, 2.4, 4.6, 2.4, -1.05)], [hit(bus, 8.2, 6.1, 2.9)],
    [hit(cars.engine, 5.2, 4, 2.4), hit(cars.coach, 4.9, 3.7, 2.4), hit(cars.wagon, 3.4, 2.4, 2.4)], [rain.cloth as THREE.Mesh, hit(brolly, 1.2, SHAFT, 1.2)], [hit(heaven.g, 6.4, 6.4, 1)],
  ];
  const owner = new Map(boxes.flatMap((all, i) => all.map((m) => [m as THREE.Object3D, i] as const)));

  return {
    root, set, tape, seen, shots, dir,
    score: [[LAND, "thud"], [HIT, "steel", 0.7], ...row(4, NUDGED, SLIDE, "glass"), [PUSHED, "wood", 0.6], [SHOVED, "thud", 0.5], [BELL, "bell", 0.8], [DROPPED, "cup"], ...row(Math.floor((ARRIVE - LEAVE - 0.7) / 0.29), LEAVE + 0.3, 0.29, "tick", 0.7), ...row(Math.floor((ARRIVE - LEAVE - 0.7) / 0.29), LEAVE + 0.39, 0.29, "tick", 0.4), [ARRIVE, "thud", 0.5], [OPEN, "note"]],
    goal: hang.clone().setY(RAIL + PLATEAU + CUP),
    landed: W(FM + 0.5, 0),
    /** The next stop has its own copy of the umbrella and the bowl, and flies off with it. */
    tip: (x) => (brolly.visible = bowlOn.visible = x <= 0),
    tipping: (R) => lift(R) + 1.62 * clamp((R - TOP) / (TIP * 1.15)) ** 2,
    events: { START: T0, LAND, SHOW: ARRIVE + 1, CLEAR: NUDGED - 0.1, TOP, HIT, NUDGED, SHOVED, BELL, DROPPED, LEAVE, UP: up, ARRIVE, OPEN, CUPPED: ARRIVE, END },
    lamps: [
      ...[1, 4, 6].map((i) => ({ x: W(lampAt(i), 0).x, y: 0, z: W(0, 0, NEAR + 1).z, colour: colour("butter"), glow: { get value() { return lit.array[i]; }, set value(_) {} } })),
      { x: W(FM + 31, 0).x, y: 0, z: W(0, 0, 0).z, colour: colour("red"), glow: glow.bus },
      { x: hang.x, y: 0, z: W(0, 0, -12).z, colour: colour("orange"), glow: glow.cloth },
    ],
    touch: {
      things: boxes.flat(),
      pick: (h) => owner.get(h.object) ?? -1,
      say: (h) => (owner.get(h.object) === 6 && !sky().day ? "It is night there now." : (THINGS[owner.get(h.object) ?? -1] ?? "")),
      hover(i, d) {
        let moving = false;
        for (let n = 0; n < raised.length; n++) {
          const to = n === i ? 1 : 0, off = to - raised[n];
          if (Math.abs(off) < 1e-3) raised[n] = to;
          else {
            raised[n] += off * (1 - Math.exp(-d * 13));
            moving = true;
          }
        }
        return moving;
      },
      poke(i, u) {
        const more = u < 1.5;
        poked.i = more ? i : -1;
        poked.u = u;
        return more;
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

/** What the line of text says about each thing. */
const THINGS = [
  "A black and yellow taxi.",
  "Cutting chai: half a glass of tea.",
  "A dabba, for lunch.",
  "A red double-decker.",
  "The train up through the hills.",
  "An umbrella, for the rain in Pune.",
  "The sun, where it stands over Pune now.",
];
