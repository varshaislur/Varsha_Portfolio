import * as THREE from "three";
import { BALL } from "../ball";
import { clamp, lin, mix, ring, step } from "../maths";
import { bar, block, box, chrome, dominoes, fuse, group, paint, put, railway, rod, vec } from "../parts";
import { colour, lacquer, type Colour } from "../set";
import { see } from "../shots";
import { Tape } from "../tape";
import { track } from "../track";
import { smallFont, widthOf } from "../type";
import { chalk, drop, getUp, print, recorded, row, workshop, type Scene, type World } from "./scene";
import { type Hit } from "../score";

/** The three items in the project's own sample data: how many are left, and the level set for each. */
const ITEMS = [
  { name: "Gaming console", left: 2, level: 5, c: "cobalt" },
  { name: "Office chair", left: 3, level: 5, c: "butter" },
  { name: "Winter jacket", left: 7, level: 10, c: "pink" },
] as const;
type Shop = ReturnType<typeof workshop>;

/** A parcel, standing on its base, with tape over the top. */
function parcel(w: Shop, parent: THREE.Object3D, c: Colour, size: [number, number, number], glow?: { value: number }) {
  const [x, y, z] = size, g = group(parent);
  put(block(x, y, z, 0.13), glow ? w.keep(lacquer(c, { roughness: 0.5, clearcoat: 0.5 }, { glow })) : paint(c, { roughness: 0.5, clearcoat: 0.5 }), g, 0, y / 2, 0);
  put(block(x * 0.24, y + 0.03, z + 0.03, 0.12), paint("cream", { roughness: 0.6, clearcoat: 0.2 }), g, 0, y / 2, 0);
  return fuse(g);
}

/** A letter with its flap drawn on and a red seal. Its middle is at the origin. */
function envelope(parent: THREE.Object3D, w: number, h: number, body: THREE.Material) {
  const g = group(parent), red = paint("red", { roughness: 0.6, clearcoat: 0.3 }), z = 0.1;
  put(block(w, h, 0.18, 0.08), body, g);
  for (const s of [-1, 1]) bar(vec(s * (w / 2 - 0.08), h / 2 - 0.08, z), vec(0, -h * 0.06, z), 0.035, red, g);
  put(rod(h * 0.15, 0.1).rotateX(Math.PI / 2), red, g, 0, -h * 0.06, z + 0.02);
  return g;
}

/** A letter box on a pole. `y` is the middle of its slot, on the left side. */
function letterbox(w: Shop, parent: THREE.Object3D, [x, y, z]: readonly [number, number, number]) {
  const g = group(parent, x, y, z), glow = { value: 0 };
  put(rod(0.19, y - 1), paint("ink"), g, 0, -1 - (y - 1) / 2, 0);
  put(rod(0.8, 0.2, 0.7), paint("ink"), g, 0, 0.1 - y, 0);
  const head = group(g, 0, -1.1, 0);
  put(block(3.3, 2.3, 1.9, 0.7), w.keep(lacquer("sky", {}, { glow })), head, 0, 1.1, 0);
  put(block(0.1, 1.7, 0.34, 0.05), paint("#0b1140"), head, -1.63, 1.1, 0);
  const flag = group(head, 0.95, 1.1, 1.02);
  put(block(0.2, 1.7, 0.14, 0.05), paint("red"), flag, 0, 0.75, 0);
  put(block(0.95, 0.66, 0.14, 0.06), paint("red"), flag, 0.45, 1.35, 0);
  return { head, flag, glow };
}

/** Rollers between two rails, following a line down to the floor. */
function conveyor(points: THREE.Vector3[], wide: number, parent: THREE.Object3D) {
  const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
  curve.arcLengthDivisions = 600;
  const length = curve.getLength(), up = vec(0, 1, 0), R = 0.15, STEP = 0.44, n = Math.floor(length / STEP);
  /** Where something lies on the rollers `s` along, `half` its length. */
  const at = (s: number, half = 0.05) => {
    const a = curve.getPointAt(clamp((s - half) / length)), b = curve.getPointAt(clamp((s + half) / length)), x = b.clone().sub(a).normalize(), z = x.clone().cross(up).normalize(), y = z.clone().cross(x);
    return { p: a.add(b).multiplyScalar(0.5), x, y, z };
  };
  const rollers = new THREE.InstancedMesh(rod(R, wide + 0.16).rotateX(Math.PI / 2), chrome, n + 1), M = new THREE.Matrix4(), rails: THREE.Vector3[][] = [[], []];
  for (let i = 0; i <= n; i++) {
    const q = at(i * STEP);
    rollers.setMatrixAt(i, M.makeBasis(q.x, q.y, q.z).setPosition(q.p.clone().addScaledVector(q.y, -R)));
    [-1, 1].forEach((s, k) => rails[k].push(q.p.clone().addScaledVector(q.z, s * (wide / 2 + 0.16)).addScaledVector(q.y, -R)));
    if (i % 6 === 3 && q.p.y > 0.7) for (const s of [-1, 1]) {
      const foot = q.p.clone().addScaledVector(q.z, s * (wide / 2 + 0.16)), h = foot.y - R;
      put(rod(0.09, h), paint("ink"), parent, foot.x, h / 2, foot.z);
    }
  }
  rollers.castShadow = rollers.receiveShadow = true;
  rollers.frustumCulled = false;
  parent.add(rollers);
  for (const r of rails) put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(r), n * 2, 0.17, 8), paint("ink"), parent);
  return { length, at };
}

/** Orders push boxes off a shelf. When it runs low its edge turns red and one letter flies out. The next order sends none. */
function story(tall: boolean): Scene {
  const w = workshop(), { root } = w;
  const L = tall
    ? { B: 1.62, cx: 0.2, gap: 2.62, tower: 2.3, post: [4.9, 14.4, -9.5] as const }
    : { B: 1.9, cx: 1.2, gap: 2.9, tower: 2.7, post: [15.6, 7.4, -6] as const };
  const { B, cx } = L, N = 5, PITCH = B + 0.12, LONG = N * PITCH + 0.16, x0 = cx - LONG / 2, zr = -3, DEEP = B + 0.5, EDGE = 0.66;
  const shelf = [0, 1, 2].map((i) => 0.5 + EDGE + i * L.gap), TOP = shelf[2], ROOF = TOP + B + 0.62;

  // ---------- the rack ----------
  const rack = group(root, 0, 0, zr);
  for (const x of [x0 - 0.14, x0 + LONG + 0.14]) for (const z of [-1, 1]) put(block(0.28, ROOF + 0.2, 0.28, 0.06), paint("ink"), rack, x, (ROOF + 0.2) / 2, z * (DEEP / 2 - 0.12));
  put(block(LONG + 0.7, 0.26, DEEP + 0.2, 0.1), paint("ink"), rack, cx, ROOF + 0.13, 0);
  fuse(rack);
  const alarm = { value: 0 }, edge = w.keep(lacquer("cream", { roughness: 0.5, clearcoat: 0.5 }, { glow: alarm })), edgeInk = w.keep(lacquer("ink", { roughness: 0.85, clearcoat: 0 }, { glow: alarm }));
  shelf.forEach((y, i) => {
    const mine = i === 2;
    put(block(LONG, EDGE, DEEP, 0.1), mine ? edge : paint("cream", { roughness: 0.5, clearcoat: 0.5 }), root, cx, y - EDGE / 2, zr);
    print(ITEMS[2 - i].name, tall ? 0.5 : 0.46, root, x0 + 0.3, y - EDGE / 2, zr + DEEP / 2 + 0.012, { small: true, ink: mine ? edgeInk : "ink" });
  });
  // The other two items, at the numbers they have in the sample data. Neither is low enough for a letter.
  const still = [
    ...Array.from({ length: 3 }, (_, i) => ({ y: shelf[1], c: ITEMS[1].c, x: x0 + 0.1 + PITCH * 1.2 * (i + 0.55), z: 0, s: [B * 1.02, B * 0.98, B] as [number, number, number] })),
    ...Array.from({ length: 7 }, (_, i) => ({ y: shelf[0] + (i > 4 ? B * 0.52 : 0), c: ITEMS[2].c, x: x0 + 0.08 + PITCH * (i > 4 ? i - 4.1 : i * 0.96 + 0.5), z: 0.1, s: [B * 0.9, B * 0.5, B * 0.86] as [number, number, number] })),
  ].map((b) => {
    const m = parcel(w, root, b.c, b.s);
    m.position.set(b.x, b.y, zr + b.z);
    return { m, sway: w.sway(b.x, b.y + b.s[1] / 2, zr + 1, 0.45) };
  });

  // ---------- orders come in from the left: a tower counts them and pushes ----------
  const tx = x0 - 0.75 - L.tower / 2, HIGH = TOP + B * 0.5 + 0.9, DT = 2.6, tower = group(root, tx, 0, zr);
  put(block(L.tower, HIGH, DT, 0.3), paint("sky"), tower, 0, HIGH / 2, 0);
  put(rod(0.34, 0.5).rotateZ(Math.PI / 2), chrome, tower, L.tower / 2 + 0.1, TOP + B / 2, 0);
  put(rod(0.13, L.tower + 0.1).rotateZ(Math.PI / 2), chrome, tower, 0, HIGH + 0.05, DT / 2 - 0.4);
  const button = put(rod(0.62, 0.4).rotateZ(Math.PI / 2), paint("red"), tower, -L.tower / 2 - 0.16, 1.35, 0);
  const near = tx - L.tower / 2, h = 1.9, th = 0.36, lx = near - 1.55, touching = Math.asin(clamp((near - 0.3 - lx - th / 2) / h, 0, 1));
  const arrive = row(tall ? [vec(lx - 5, 0, zr + 9), vec(lx - 2.6, 0, zr + 5), vec(lx - 1.2, 0, zr + 1.4), vec(lx, 0, zr)] : [vec(lx - 9.8, 0, zr - 4), vec(lx - 6, 0, zr - 2.4), vec(lx - 2.4, 0, zr - 0.3), vec(lx, 0, zr)], { h, t: th, gap: 1.02, beat: 0.1, start: 0.25, colours: ["cream"], last: (t) => leanOn(t) });
  const lean = drop(h, 5, touching, 0.1), leanOn = (t: number) => lean(t - arrive.hits[arrive.hits.length - 1]);
  const chain = dominoes(arrive.list, arrive.size, root);

  const GO = arrive.end + 0.12, SHOVE = 0.46, pushes = [GO, GO + 1.5, GO + 3, GO + 6.35], LOW = pushes[2] + SHOVE, AGAIN = pushes[3] + SHOVE;
  const shoved = (t: number) => pushes.reduce((a, p) => a + clamp((t - p) / SHOVE) ** 1.6, 0);
  const paddle = put(block(0.24, B * 0.94, B * 0.94, 0.1), paint("red"), root, 0, TOP + B / 2, zr), rodIn = put(rod(0.17, 1).rotateZ(Math.PI / 2), chrome, root, 0, TOP + B / 2, zr);

  // ---------- how many are left ----------
  const CARD = 2.3, THIN = 0.17, flip = drop(CARD, 0.6, Math.PI - 0.03, 0.24);
  const cards = [5, 4, 3, 2, 1].map((n, i) => {
    const low = n <= 2, glow = { value: 0 }, g = group(root, tx, HIGH + 0.05, zr + DT / 2 - 0.4), m = group(g, 0, 0.12, -(i + 0.5) * THIN - 0.13);
    put(block(L.tower - 0.35, CARD, THIN * 0.86, 0.07), w.keep(lacquer(low ? "red" : "cream", { roughness: 0.5, clearcoat: 0.4 }, { glow })), m, 0, CARD / 2, 0);
    print(`${n}`, 1.6, m, 0, CARD / 2, THIN * 0.43 + 0.012, { align: "middle", ink: low ? "cream" : "ink" });
    return { g, glow, falls: pushes[i] === undefined ? 1e9 : pushes[i] + SHOVE * 0.8, sway: w.sway(tx, HIGH + 1.4, zr, 0.5) };
  });

  // ---------- down the rollers ----------
  const end = x0 + LONG, zb = tall ? 5.2 : 5.6;
  const belt = conveyor(
    tall
      ? [vec(end - 0.05, TOP, zr), vec(end + 1.1, TOP - 0.1, zr), vec(end + 2.5, TOP - 1.5, zr + 1.2), vec(end + 2.8, 2.5, zr + 4.4), vec(end + 1.6, 1, zr + 7.2), vec(end - 1.5, 0.85, zb + 3.2), vec(end - 9.6, 0.85, zb + 3.2)]
      : [vec(end - 0.05, TOP, zr), vec(end + 1.5, TOP - 0.05, zr), vec(end + 5.4, 2.7, zr + 0.4), vec(end + 7.9, 1.1, zr + 2.4), vec(end + 7.6, 0.85, zr + 6.4), vec(end + 4.2, 0.85, zb + 0.2), vec(end - 4.2, 0.85, zb + 0.2)],
    B, root,
  );
  const boxes = Array.from({ length: N }, (_, i) => {
    const glow = { value: 0 }, m = parcel(w, root, ITEMS[0].c, [B, B, B], glow), order = N - 1 - i, away = (pushes[order] ?? 1e9) + SHOVE, home = belt.length - B / 2 - 0.1 - order * PITCH;
    let s = PITCH / 2 - 0.08, v = (1.6 * PITCH) / SHOVE;
    const roll = recorded(6, (dt) => {
      v = Math.max(s < home - 0.4 ? 1.7 : 0, v + (-13 * belt.at(s, 0.2).x.y - 0.32 * v) * dt);
      s += v * dt;
      if (s > home) {
        s = home;
        v = 0;
      }
      return s;
    });
    let rest = 0;
    while (rest < 6 && roll(rest) < home - 0.01) rest += 0.02;
    return { m, glow, away, roll, rest, sway: w.sway(x0 + PITCH * (i + 0.5), TOP + 1, zr + 1, 0.4) };
  });
  const REST = boxes[1].away + boxes[1].rest;

  // ---------- one letter ----------
  const mx = tall ? cx + 1 : cx + LONG * 0.27, mailer = group(root, mx, ROOF + 0.26, zr), MW = tall ? 2.7 : 3, siren = { value: 0 };
  put(block(MW, 1.1, 1.7, 0.2), paint("red"), mailer, 0, 0.55, 0);
  put(block(MW - 0.5, 0.06, 0.4, 0.03), paint("#0b1140"), mailer, 0, 1.1, -0.25);
  const lampAt = group(root, tall ? cx - 2.6 : cx - LONG * 0.12, ROOF + 0.26, zr);
  put(rod(0.62, 0.24), paint("ink"), lampAt, 0, 0.12, 0);
  put(new THREE.SphereGeometry(0.52, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.25, 1), w.keep(lacquer("butter", {}, { glow: siren })), lampAt, 0, 0.24, 0);
  const sent = group(root, mx, ROOF + 0.3, zr + 0.96), SW = MW * 0.72;
  put(block(SW, 1.05, 0.16, 0.07), chalk, sent, 0, 0.52, 0);
  print("Sent", (SW - 0.6) / widthOf("Sent", 1), sent, 0, 0.52, 0.092, { align: "middle", ink: "red" });
  const box_ = letterbox(w, root, L.post), EW = 2.3, EH = 1.55, shine = { value: 0 };
  const letter = envelope(root, EW, EH, w.keep(lacquer("cream", { roughness: 0.55, clearcoat: 0.3 }, { glow: shine })));
  const POP = LOW + 0.5, FLY = POP + 0.6, LAND = FLY + 1.05, SENT = LAND + 0.15;
  const a = vec(mx, ROOF + 0.9, zr - 0.25), b = vec(mx, ROOF + 2.7, zr - 0.25), c = vec(L.post[0] - 2.05, L.post[1], L.post[2]);
  const flight = new THREE.CubicBezierCurve3(b, tall ? vec(mx - 5, ROOF + 6, zr) : vec(mx + 1, ROOF + 4.2, zr), tall ? vec(c.x - 6, c.y + 0.6, c.z) : vec(c.x - 5.5, c.y + 1.8, c.z), c);
  const trails = [-0.45, 0, 0.45].map((y, i) => ({ y, long: [1.6, 2.6, 1.3][i], m: put(block(1, 0.09, 0.09, 0.04), chalk, root) }));
  trails.forEach((q) => (q.m.castShadow = false));
  const END = Math.max(REST, AGAIN + 2) + 0.5;

  const redLamp = w.lamp(cx, zr + 4, colour("red"), 16), blueLamp = w.lamp(tall ? cx - 2 : cx + 5, zb, colour("cobalt"), 12);
  const cream = colour("cream"), red = colour("red"), ink = colour("ink"), M = new THREE.Matrix4(), p = vec(0, 0, 0), d = vec(0, 0, 0);
  /** 1 the moment the shelf is low, with a blink each time an order is taken from it after that. */
  const danger = (t: number) => step(LOW, LOW + 0.2, t);
  return {
    root, END, score: [...pushes.map((t): Hit => [t + SHOVE, "wood", 0.7]), [LOW, "bell", 0.5], [FLY, "tick"], [LAND, "cup", 0.6], [AGAIN, "thud", 0.4]], lamps: w.lamps, loose: w.loose, dispose: w.dispose,
    set(t) {
      chain.set(t);
      still.forEach((q) => q.m.rotation.set(q.sway.z * 0.6, 0, -q.sway.x * 0.6));
      const k = shoved(t), px = x0 + 0.02 + k * PITCH, jolt = pushes.reduce((s, u) => s + ring(t - u - SHOVE, 9, 40), 0);
      paddle.position.x = px - 0.1;
      const from = tx + L.tower / 2;
      rodIn.position.x = (from + px - 0.2) / 2;
      rodIn.scale.x = Math.max(0.01, px - 0.2 - from);
      button.position.x = -L.tower / 2 - 0.16 + 0.24 * step(GO - 0.16, GO - 0.02, t);
      cards.forEach((q, i) => {
        const fall = flip(t - q.falls), front = i === 0 || t > cards[i - 1].falls;
        q.g.rotation.x = fall + (fall ? 0 : -Math.abs(q.sway.z) * 0.4);
        q.glow.value = front ? 0.55 * step(-0.1, 0.25, i ? t - cards[i - 1].falls : 1) * (fall > 1 ? 0.25 : 1) : 0;
      });
      boxes.forEach((q, i) => {
        const u = t - q.away;
        if (u <= 0) {
          q.m.position.set(x0 + 0.08 + PITCH * (i + 0.5 + k), TOP, zr);
          q.m.rotation.set(q.sway.z * 0.5, 0, -q.sway.x * 0.5 + 0.02 * jolt);
        } else {
          const at = belt.at(q.roll(u), B * 0.36), knock = 0.05 * ring(u - q.rest, 7, 24);
          q.m.setRotationFromMatrix(M.makeBasis(at.x, at.y, at.z));
          q.m.position.copy(at.p);
          q.m.rotateZ(-knock);
        }
        q.glow.value = 0.35 + (u > 0 ? 0.5 * Math.exp(-Math.max(0, u - q.rest) * 1.2) : 0);
      });

      // Low: the edge turns red, the lamp flashes, and the letter goes.
      const low = danger(t), blink = (at: number, last: number) => (t > at && t < last ? 0.5 + 0.5 * Math.sin((t - at) * 15 - 1.5) : 0);
      const flash = Math.max(blink(LOW, LAND), blink(AGAIN, AGAIN + 1.25));
      edge.color.lerpColors(cream, red, low);
      edgeInk.color.lerpColors(ink, cream, low);
      alarm.value = 0.25 + low * (0.45 + 0.8 * flash);
      siren.value = flash * 2.2 + 0.12;
      lampAt.scale.y = 1 + 0.12 * flash;
      redLamp.value = low * (0.4 + 0.9 * flash);
      blueLamp.value = 0.5 * step(pushes[0] + 1, pushes[0] + 3, t);
      const up = lin(POP, POP + 0.42, t), go = lin(FLY, LAND, t), f = go * go * (1.7 - 0.7 * go);
      letter.visible = t > POP;
      if (go <= 0) p.lerpVectors(a, b, 1 - (1 - up) ** 3);
      else flight.getPoint(f, p);
      flight.getTangent(Math.max(0.001, f), d);
      const slope = Math.atan2(d.y, d.x), knock = ring(t - LAND, 6, 22);
      letter.position.copy(p);
      letter.position.x += go >= 1 ? 0.12 * knock : 0;
      letter.rotation.z = go > 0 ? mix(-0.12, slope * 0.75, step(0, 0.2, go)) * (1 - step(0.75, 1, go)) + 0.05 * knock : -0.12 * up + 0.07 * ring(t - POP - 0.3, 5, 16);
      shine.value = 0.6 + 0.5 * step(POP, POP + 0.3, t) * (1 - step(LAND, LAND + 1, t));
      const fast = Math.sin(clamp(go) * Math.PI) ** 1.4;
      trails.forEach((q) => {
        q.m.visible = fast > 0.05;
        q.m.scale.x = Math.max(0.01, q.long * fast);
        q.m.rotation.z = letter.rotation.z;
        const back = -EW / 2 - 0.35 - (q.long * fast) / 2, r = letter.rotation.z;
        q.m.position.set(p.x + back * Math.cos(r) - q.y * Math.sin(r), p.y + back * Math.sin(r) + q.y * Math.cos(r), p.z);
      });
      box_.head.rotation.z = -0.07 * knock;
      box_.flag.rotation.z = Math.PI / 2 + 0.05 - (getUp(t - LAND - 0.1, 0.36) + 1) * (Math.PI / 2 + 0.05);
      box_.glow.value = 0.3 + 0.7 * step(LAND, LAND + 0.1, t) * Math.exp(-Math.max(0, t - LAND) * 0.8);
      // Marked as sent: the next time, nothing comes out.
      const no = ring(t - AGAIN - 0.12, 2.6, 24);
      sent.rotation.x = (-getUp(t - SENT, 0.34) * Math.PI) / 2;
      sent.rotation.z = 0.12 * no;
      sent.visible = t > SENT;
      mailer.rotation.z = 0.02 * Math.sin((t - POP) * 50) * step(LOW, LOW + 0.1, t) * (1 - step(POP, POP + 0.1, t)) + 0.035 * no;
      mailer.scale.y = 1 + 0.1 * ring(t - POP, 7, 20);
    },
    shots: tall
      ? [see(-1, [0, 0, 0], 62, 1.25, 28, 0.25), see(GO - 0.3, [near - 0.4, 1.4, zr + 1], 25, 0.42, 30, 0.1), see(pushes[1], [cx + 0.6, 4.6, zr + 2], 32, 0.34, 28, 0.04), see(LOW, [cx + 0.6, 5, zr + 2], 30, 0.32, 28, 0.02), see(FLY + 0.3, [cx + 0.8, 5.6, zr + 2], 36, 0.32, 28), see(AGAIN, [cx + 0.7, 3.8, zr + 2], 34.5, 0.36, 28), see(END, [cx + 0.7, 2.8, zr + 3], 35.5, 0.4, 28)]
      : [see(-1, [-4, 0, 0], 40, 1.2, 28, 0.3), see(GO - 0.3, [near - 0.6, 2.2, zr + 1], 16, 0.3, 30, 0.16), see(pushes[1], [cx - 2, 4, zr], 18, 0.24, 29, 0.08), see(LOW - 0.1, [cx - 2.4, 4.9, zr], 16.6, 0.2, 29, 0.03), see(FLY + 0.4, [cx + 0.6, 4.8, zr], 20.4, 0.21, 28, -0.01), see(LAND + 0.6, [cx + 1.4, 4.4, zr], 20.6, 0.24, 28, -0.02), see(AGAIN, [cx, 4, zr], 20, 0.27, 28), see(END, [cx + 0.4, 3.3, zr], 21.6, 0.3, 28)],
  };
}

/** A ball looks at every item twice. The first time one is too low and a letter goes. The second time that item is marked. */
function closer(tall: boolean): Scene {
  const w = workshop(), { root } = w;
  const L = tall ? { cx: 0, lane: 4.7, wide: 3.5, high: 6.6, post: [3.2, 12.4, -7] as const, far: 7.6 } : { cx: 8.4, lane: 5.1, wide: 3.9, high: 6.6, post: [18, 9.2, -8] as const, far: 8.4 };
  const x = (i: number) => L.cx + (i - 1) * L.lane, zc = -2.6, FOOT = 1.7, zt = 1.4;

  // ---------- the ball rolls past, and back ----------
  const low = 1.05, hi = tall ? 4.4 : 4.9, f = L.far;
  const tr = track([vec(L.cx - f - 3.4, hi + 0.5, zt - 1.6), vec(L.cx - f - 1.2, hi - 1.1, zt - 0.7), vec(L.cx - f + 1.4, low + 0.7, zt), vec(L.cx - f + 4.2, low, zt), vec(L.cx, low - 0.06, zt), vec(L.cx + f - 4.2, low, zt), vec(L.cx + f - 1.4, low + 0.7, zt), vec(L.cx + f + 1.2, hi - 1.1, zt - 0.7), vec(L.cx + f + 3.4, hi + 0.5, zt - 1.6)], { v0: 0.6, g: 15, slowest: 0.6, t0: 0.3 });
  railway(tr, root, { ground: () => 0 });
  const tape = new Tape(0.3, BALL), first: number[] = [], second: number[] = [];
  let s = 1.2, v = 0;
  for (let u = 0, quiet = 0; u < 12 && quiet < 0.4; u += Tape.dt) {
    const i = Math.min(tr.n, Math.max(0, s / tr.ds)), a = Math.floor(i), b = Math.min(tr.n, a + 1), k = i - a, at = tr.P[a].clone().lerp(tr.P[b], k);
    tape.add(at, tr.N[a]);
    const passed = [0, 1, 2].filter((q) => (v > 0 ? at.x >= x(q) : at.x <= x(q)));
    for (const q of passed) if (v > 0 && first[q] === undefined) first[q] = 0.3 + u;
      else if (v < 0 && first.length === 3 && second[q] === undefined && at.x <= x(q)) second[q] = 0.3 + u;
    // After the second look it is let down gently, so that it comes to rest in front of them.
    const drag = second[0] === undefined ? 0.05 : 1.5;
    v += (-(5 / 7) * 15 * tr.T[a].y - drag * v) * Tape.dt;
    s += v * Tape.dt;
    quiet = Math.abs(v) < 0.05 && second[0] !== undefined && Math.abs(tr.T[a].y) < 0.02 ? quiet + Tape.dt : 0;
  }
  const END = tape.end + 0.3;

  // ---------- three items, each with its level ----------
  const faint = { value: 0.3 }, card = w.keep(lacquer("cream", { roughness: 0.6, clearcoat: 0.3 }, { glow: faint }));
  const items = ITEMS.map((it, i) => {
    const g = group(root, x(i), 0, zc), gone = it.level === 10 ? 2 : 1, rows = it.level / gone, cell = L.high / rows, glow = { value: 0 }, mark = { value: 0 };
    put(block(L.wide + 0.5, FOOT, 2.2, 0.2), paint("ink"), g, 0, FOOT / 2, 0);
    print(it.name, Math.min(0.62, (L.wide - 0.1) / widthOf(it.name, 1, { face: smallFont })), g, 0, FOOT / 2, 1.112, { small: true, align: "middle", ink: chalk });
    put(block(L.wide + 0.3, L.high + 0.3, 0.3, 0.12), card, g, 0, FOOT + L.high / 2 + 0.15, -0.75);
    const fill = w.keep(lacquer(it.c, { roughness: 0.45, clearcoat: 0.6 }, { glow }));
    const cw = (L.wide - 0.2) / gone;
    for (let n = 0; n < it.left; n++) put(block(cw - 0.14, cell - 0.16, 1.2, 0.13), fill, g, (n % gone - (gone - 1) / 2) * cw, FOOT + 0.1 + cell * (Math.floor(n / gone) + 0.5), 0.02);
    // Half of the level: below this line a letter goes.
    const line = put(rod(0.1, L.wide + 1).rotateZ(Math.PI / 2), w.keep(lacquer("red", {}, { glow: mark })), g, 0, FOOT + 0.1 + L.high / 2, 0.86);
    return { ...it, g, glow, mark, line, sway: w.sway(x(i), 5, zc, 0.3) };
  });
  const tag = group(items[2].g, L.wide / 2 + 1.12, FOOT + 0.1 + L.high / 2, 0.86);
  put(block(1.7, 0.95, 0.26, 0.12), card, tag);
  print("Half", 0.56, tag, 0, 0, 0.142, { small: true, align: "middle" });

  // ---------- one letter, and a mark ----------
  const SEND = first[0] + 0.25, FLY = SEND + 0.55, LAND = FLY + 1, shine = { value: 0 }, letter = envelope(root, 2.3, 1.55, w.keep(lacquer("cream", { roughness: 0.55, clearcoat: 0.3 }, { glow: shine })));
  const inBox = letterbox(w, root, L.post), top = FOOT + L.high;
  const from = vec(x(0), top - 0.6, zc - 0.2), over = vec(x(0), top + 1.7, zc - 0.2), to = vec(L.post[0] - 2.05, L.post[1], L.post[2]);
  const flight = new THREE.CubicBezierCurve3(over, vec(x(0) + 0.6, top + 4, zc), vec(to.x - 4, to.y + 1, to.z), to);
  const sent = group(items[0].g, 0, top + 0.3, -0.6), sw = L.wide * 0.86;
  put(block(sw, 1.5, 0.2, 0.09), paint("red"), sent, 0, 0.75, 0);
  print("Sent", (sw - 0.8) / widthOf("Sent", 1), sent, 0, 0.75, 0.112, { align: "middle", ink: chalk });
  items.forEach((q) => w.seen.push(box(q.g, 0, FOOT + L.high / 2, -0.4, L.wide, L.high, 1.4, colour(q.c), 0, q.glow)));
  const lamp = w.lamp(x(0), 1, colour("red"), 11), p = vec(0, 0, 0), d = vec(0, 0, 0);
  return {
    root, END, score: [...first.map((t): Hit => [t, "note", 0.6]), ...second.map((t): Hit => [t, "note", 0.4]), [FLY, "tick"], [LAND, "cup", 0.6]], tape, lamps: w.lamps, seen: w.seen, loose: w.loose, dispose: w.dispose,
    set(t) {
      let hot = 0;
      items.forEach((q, i) => {
        const a = t - first[i], b = t - second[i], look = (a > 0 ? Math.exp(-a * 2) : 0) + (b > 0 ? Math.exp(-b * 2) : 0), under = q.left < q.level / 2;
        q.glow.value = 0.34 + 0.9 * look;
        q.mark.value = 0.3 + look * (under ? 2 : 0.6);
        q.line.scale.y = q.line.scale.z = 1 + 0.5 * look;
        q.g.rotation.set(-0.02 * look + q.sway.z * 0.3, 0, -q.sway.x * 0.3);
        if (under) hot = look;
      });
      lamp.value = hot * 1.3;
      const up = lin(SEND, SEND + 0.42, t), go = lin(FLY, LAND, t), f = go * go * (1.7 - 0.7 * go), knock = ring(t - LAND, 6, 22);
      letter.visible = t > SEND;
      if (go <= 0) p.lerpVectors(from, over, 1 - (1 - up) ** 3);
      else flight.getPoint(f, p);
      flight.getTangent(Math.max(0.001, f), d);
      letter.position.copy(p);
      letter.rotation.z = go > 0 ? mix(-0.1, Math.atan2(d.y, d.x) * 0.75, step(0, 0.2, go)) * (1 - step(0.75, 1, go)) + 0.05 * knock : -0.1 * up;
      shine.value = 0.7;
      inBox.head.rotation.z = -0.07 * knock;
      inBox.flag.rotation.z = Math.PI / 2 + 0.05 - (getUp(t - LAND - 0.1, 0.36) + 1) * (Math.PI / 2 + 0.05);
      inBox.glow.value = 0.35 + 0.6 * step(LAND, LAND + 0.1, t) * Math.exp(-Math.max(0, t - LAND));
      sent.visible = t > FLY;
      sent.rotation.x = (-getUp(t - FLY, 0.34) * Math.PI) / 2;
      sent.rotation.z = 0.11 * ring(t - second[0], 2.4, 22);
    },
    shots: tall
      ? [see(-1, [0, 4.6, 0], 32, 0.3, 28, 0.12), see(LAND, [0, 4.8, 0], 37, 0.32, 28, 0.03), see(END, [0, 3.2, 0], 38, 0.36, 28)]
      : [see(-1, [2.4, 4.2, 0], 19, 0.26, 28, 0.14), see(first[0], [2.4, 4.2, 0], 19, 0.26, 28, 0.08), see(LAND, [2.8, 4.9, 0], 21, 0.27, 28, 0.02), see(END, [2.4, 4, 0], 21.8, 0.3, 28)],
  };
}

const world: World = { story, closer };
export default world;
