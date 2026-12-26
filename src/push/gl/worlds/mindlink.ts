import * as THREE from "three";
import { clamp, G, lin, ring, step } from "../maths";
import { block, chrome, dominoes, group, paint, put, rod, vec } from "../parts";
import { colour, lacquer, type Colour } from "../set";
import { see } from "../shots";
import { chalk, coast, drop, many, plunge, print, row, workshop, type Scene, type World } from "./scene";
import { row as beats, type Hit } from "../score";

type Shop = ReturnType<typeof workshop>;
const S = 1.3, PITCH = 1.44, LINE = 1.8, FOOT = 0.7, NIGHT = "#0b1140";

/** One letter on a block. */
function key(w: Shop, parent: THREE.Object3D, ch: string, c: Colour) {
  const glow = { value: 0.3 }, g = group(parent);
  put(block(S, S, S, 0.2), w.keep(lacquer(c, { roughness: 0.4, clearcoat: 0.6 }, { glow })), g);
  print(ch, 0.95, g, 0, 0.09, S / 2 + 0.012, { align: "middle" });
  return { g, glow };
}

/** An editor window standing up, with room for `cols` blocks on each of its lines. */
function editor(w: Shop, parent: THREE.Object3D, o: { at: THREE.Vector3; yaw?: number; c: Colour; who: string; cols: number; lines?: number }) {
  const { at, yaw = 0, c, who, cols, lines = 1 } = o, W = cols * PITCH + 1.5, PANE = lines * LINE + 0.3, TOP = FOOT + PANE + 1.15;
  const g = group(parent, at.x, at.y, at.z), shine = { value: 0.2 }, frame = w.keep(lacquer(c, { roughness: 0.42, clearcoat: 0.7 }, { glow: shine }));
  g.rotation.y = yaw;
  put(block(W + 0.3, FOOT, 2.7, 0.22), frame, g, 0, FOOT / 2, 0);
  put(block(W, TOP - 0.15, 0.6, 0.26), frame, g, 0, TOP / 2 + 0.07, -1.05);
  put(block(W - 0.6, PANE, 0.12, 0.05), paint(NIGHT, { roughness: 0.75, clearcoat: 0.2 }), g, 0, FOOT + PANE / 2, -0.72);
  (["cream", "butter", "mint"] as const).forEach((d, i) => put(rod(0.17, 0.1).rotateX(Math.PI / 2), i ? paint(d) : chalk, g, -W / 2 + 0.72 + i * 0.5, TOP - 0.56, -0.73));
  print(who, 0.62, g, W / 2 - 0.5, TOP - 0.56, -0.735, { small: true, align: "right", ink: c === "butter" ? "ink" : "cream" });
  for (let i = 1; i < lines; i++) put(block(W - 0.6, 0.14, 1.5, 0.05), frame, g, 0, FOOT + LINE * i - 0.07, 0);
  const blink = { value: 0 }, cursor = put(block(0.2, S + 0.08, 0.6, 0.08), w.keep(lacquer("cream", {}, { glow: blink })), g);
  return {
    g, W, TOP, shine, blink, cursor,
    /** The middle of a block on a line. */
    place: (col: number, line = 0) => vec(-W / 2 + 0.78 + PITCH * (col + 0.5), FOOT + LINE * (lines - 1 - line) + S / 2, 0.02),
  };
}

/** A string of beads that a pulse can run along. */
function wire(parent: THREE.Object3D, points: THREE.Vector3[], a: Colour, b: Colour) {
  const curve = new THREE.CatmullRomCurve3(points, false, "centripetal"), length = curve.getLength(), n = Math.round(length / 0.36), from = colour(a), to = colour(b);
  const spots = Array.from({ length: n + 1 }, (_, i) => curve.getPointAt(i / n)), beads = many(new THREE.SphereGeometry(0.17, 16, 12), spots.map((_, i) => from.clone().lerp(to, i / n)), parent), M = new THREE.Matrix4();
  const core = put(new THREE.TubeGeometry(curve, n, 0.06, 8), chrome, parent);
  return {
    /** Where the pulses are, from 0 to 1 along it, and how much of it is there. */
    set(pulses: [number, number][], drawn = 1) {
      core.geometry.setDrawRange(0, Math.floor(n * drawn) * 8 * 6);
      spots.forEach((p, i) => {
        const x = i / n;
        let k = 0;
        for (const [at, force] of pulses) k += force * Math.exp(-((((x - at) * length) / 0.8) ** 2));
        const size = x <= drawn ? 1 + 1.25 * Math.min(k, 1.3) : 0;
        beads.set(i, M.makeScale(size, size, size).setPosition(p), 0.25 + 1.5 * k);
      });
      beads.done();
    },
  };
}

/** Two people type one word. Every letter lands on both sides at once, and so does the mistake. */
function story(tall: boolean): Scene {
  const w = workshop(), { root } = w;
  const L = tall ? { a: vec(-0.5, 0, -10), b: vec(0.7, 0, 2), yaw: 0.05 } : { a: vec(-6.2, 0, -0.6), b: vec(7, 0, 0.2), yaw: 0.13 };
  const COLS = 6.25, sides = [editor(w, root, { at: L.a, yaw: L.yaw, c: "red", who: "You", cols: COLS }), editor(w, root, { at: L.b, yaw: -L.yaw, c: "cobalt", who: "A friend", cols: COLS })], { W, TOP } = sides[0];

  // ---------- the push arrives ----------
  const h = 1.9, th = 0.36, edge = L.a.x - W / 2 - 0.1, lx = edge - 1.5, z = L.a.z;
  const arrive = row(tall ? [vec(lx - 3, 0, z + 9), vec(lx - 1.9, 0, z + 5), vec(lx - 0.9, 0, z + 1.6), vec(lx, 0, z)] : [vec(lx - 9, 0, z - 6), vec(lx - 5.6, 0, z - 3.6), vec(lx - 2.3, 0, z - 0.6), vec(lx, 0, z)], { h, t: th, gap: 1.02, beat: 0.1, start: 0.25, colours: ["butter"], last: (t) => lean(t - hit()) });
  const lean = drop(h, 5, Math.asin(clamp((1.5 - th / 2) / h, 0, 1)), 0.1), hit = () => arrive.hits[arrive.hits.length - 1], chain = dominoes(arrive.list, arrive.size, root);

  // ---------- the string between them ----------
  const string = wire(root, tall
    ? [vec(L.a.x + 3.6, TOP, L.a.z - 1), vec(L.a.x + 5.4, TOP + 3.4, L.a.z + 1), vec(L.b.x + 5.6, TOP + 4.4, L.b.z - 4.4), vec(L.b.x + 4, TOP, L.b.z - 1.05)]
    : [vec(L.a.x + 1.2, TOP, L.a.z - 1), vec(L.a.x + 2.6, TOP + 3, L.a.z - 1.6), vec(0.4, TOP + 4.5, -2), vec(L.b.x - 2.6, TOP + 3, L.b.z - 1.6), vec(L.b.x - 1.2, TOP, L.b.z - 1.05)], "red", "cobalt");

  // ---------- "shared", with one r too many ----------
  const HIGH = 6.4, FALL = plunge(HIGH), GO = arrive.end + 0.35, OFF = GO + 4.1;
  const typed = [
    { ch: "s", by: 0, col: 0, at: GO }, { ch: "h", by: 0, col: 1, at: GO + 0.6 }, { ch: "a", by: 0, col: 2, at: GO + 1.2 },
    { ch: "r", by: 1, col: 3, at: GO + 2.15 }, { ch: "r", by: 1, col: 4, at: GO + 2.6, off: true }, { ch: "e", by: 1, col: 4, at: OFF + 0.75 },
    { ch: "d", by: 0, col: 5, at: OFF + 1.75 },
  ];
  const DONE = typed[6].at + FALL.lands, WAVE = DONE + 0.65, END = WAVE + 2.3;
  const keys = sides.map((side) => typed.map((k) => ({ ...k, ...key(w, side.g, k.ch, k.by ? "butter" : "cream"), home: side.place(k.col), sway: w.sway(side.g.position.x + side.place(k.col).x, 1.6, side.g.position.z + 1, 0.4) })));
  // The extra one jumps off both sides, turns over in the air and ends up lying on the floor.
  const UP = 7, OUT = 5.4, down = FOOT, air = (UP + Math.sqrt(UP * UP + 2 * G * down)) / G, TURN = Math.PI * 1.5;
  const tumble = (u: number) => {
    const a = u < air ? (u / air) * Math.PI : Math.min(TURN, Math.PI + ((u - air) / 0.34) ** 1.5 * (Math.PI / 2)), on = (S / 2) * (Math.abs(Math.sin(a)) + Math.abs(Math.cos(a)));
    return { a, y: u < air ? Math.max(on, FOOT + S / 2 + UP * u - (G * u * u) / 2) : on, z: OUT * Math.min(u, air) + S * clamp((u - air) / 0.34) };
  };

  const red = w.lamp(L.a.x, L.a.z + 3, colour("red"), 12), blue = w.lamp(L.b.x, L.b.z + 3, colour("cobalt"), 12);
  return {
    root, END, score: [...typed.map((k): Hit => [k.at + FALL.lands, "wood", 0.5]), ...beats(7, WAVE, 0.09, "note")], lamps: w.lamps, loose: w.loose, dispose: w.dispose,
    set(t) {
      chain.set(t);
      const pulses: [number, number][] = [];
      const send = (from: number, at: number, long: number) => {
        const u = (t - at) / long;
        if (u > 0 && u < 1) pulses.push([from ? 1 - u : u, Math.sin(u * Math.PI) ** 0.4]);
      };
      typed.forEach((k) => send(k.by, k.at, FALL.lands));
      send(1, OFF - 0.4, 0.4);
      for (const i of [0, 1]) send(i, WAVE, 1.1);
      const col = typed.reduce((n, k) => n + step(k.at + FALL.lands - 0.06, k.at + FALL.lands + 0.06, t), 0) - step(OFF, OFF + 0.12, t);
      const thump = typed.reduce((n, k) => n + ring(t - k.at - FALL.lands, 11, 44), 0) + ring(t - OFF, 9, 34);
      sides.forEach((side, i) => {
        side.g.position.y = -0.045 * thump;
        side.g.rotation.x = 0.004 * thump;
        side.g.rotation.z = i ? 0 : -0.02 * ring(t - hit() - 0.12, 7, 26);
        side.cursor.position.copy(side.place(col)).setX(side.place(col).x - PITCH / 2 + 0.16);
        const still = typed.some((k) => Math.abs(t - k.at - FALL.lands) < 0.35);
        side.blink.value = t > END - 0.4 || still ? 1.1 : 0.15 + 0.95 * step(-0.2, 0.2, Math.sin(t * 7.5));
        let last = 0;
        keys[i].forEach((k) => {
          const u = t - k.at, l = u - FALL.lands;
          k.g.visible = u > 0;
          k.g.position.copy(k.home);
          k.g.position.y += FALL.at(u);
          k.g.scale.setScalar(step(0, 0.14, u));
          k.g.rotation.set(k.sway.z * 0.6 + 0.35 * Math.max(0, 1 - u / FALL.lands), 0, -k.sway.x * 0.6);
          if (l > 0) last = Math.max(last, Math.exp(-l * 3));
          if (k.off && t > OFF) {
            const f = tumble(t - OFF);
            k.g.position.set(k.home.x + 0.5 * step(0, 0.8, t - OFF), f.y, k.home.z + f.z);
            k.g.rotation.set(f.a, 0, 0);
          } else if (t > WAVE) {
            const v = t - WAVE - k.col * 0.11, hop = clamp(v / 0.42);
            k.g.position.y += 3.6 * hop * (1 - hop) * 0.42;
          }
          k.glow.value = 0.32 + (l > 0 ? 1.1 * Math.exp(-l * 3) : 0) + (t > WAVE ? 0.5 * Math.exp(-Math.abs(t - WAVE - 0.2 - k.col * 0.11) * 5) : 0) - (k.off && t > OFF ? 0.12 : 0);
        });
        side.shine.value = 0.16 + 0.35 * last;
        (i ? blue : red).value = 0.35 * step(0.2, 1, t) + 0.8 * last;
      });
      string.set(pulses);
    },
    shots: tall
      ? [see(-1, [-3, 0, -3], 30, 0.9, 28, -0.2), see(hit(), [-2.6, 1.6, -5], 24, 0.5, 29, -0.14), see(GO + 0.8, [0.6, 2.4, -2], 30, 0.48, 28, -0.06), see(OFF, [0.5, 1.6, -1.6], 29, 0.52, 28, 0.04), see(END, [0.5, 1, -1.4], 30.5, 0.54, 28)]
      : [see(-1, [-11, 0, 0], 20, 0.8, 28, -0.3), see(hit(), [-8, 2, 0], 15, 0.32, 29, -0.18), see(GO + 0.9, [-0.2, 3.2, 0], 18.4, 0.24, 28, -0.06), see(OFF, [0.6, 2.4, 0], 17.8, 0.28, 28, 0.03), see(END, [0, 2.4, 0], 19.4, 0.28, 28)],
  };
}

/** Somebody arrives late. Everything typed so far falls into their window in one go, and the next letter lands on all three. */
function closer(tall: boolean): Scene {
  const w = workshop(), { root } = w, CODE = ["say(", '"hi"', ")"], COLS = 4.4;
  const L = tall ? { a: vec(-4.4, 0, -6), b: vec(4.4, 0, -6), c: vec(0, 0, 3.4), yaw: 0.06, from: 17 } : { a: vec(-0.4, 0, -3.4), b: vec(8.2, 0, -3.8), c: vec(15.8, 0, 1.2), yaw: 0.05, from: 17 };
  const windows = [editor(w, root, { at: L.a, yaw: L.yaw, c: "red", who: "You", cols: COLS, lines: 3 }), editor(w, root, { at: L.b, yaw: tall ? -L.yaw : -0.05, c: "cobalt", who: "A friend", cols: COLS, lines: 3 }), editor(w, root, { at: L.c, yaw: tall ? 0 : -0.2, c: "butter", who: "New", cols: COLS, lines: 3 })];
  const { TOP } = windows[0], IN = 0.3, STOP = 1.9, JOIN = STOP + 0.2, PLUG = JOIN + 0.7, FALL = plunge(7.6, 0.22), RAIN = PLUG + 0.7, EACH = 0.055;
  const letters = CODE.flatMap((line, l) => [...line].map((ch, i) => ({ ch, line: l, col: i + (l === 1 ? 0.4 : 0) }))), LAST = RAIN + letters.length * EACH + FALL.lands + 0.9, END = LAST + FALL.lands + 1.1;
  const sets = windows.map((win) => [...letters, { ch: ";", line: 2, col: 1 }].map((k, i) => ({ ...k, ...key(w, win.g, k.ch, i === letters.length ? "pink" : k.line === 1 ? "mint" : "cream"), home: win.place(k.col, k.line), i })));
  const top = (v: THREE.Vector3, x = 0) => vec(v.x + x, TOP, v.z - 1.05);
  const first = wire(root, [top(L.a, 1), vec((L.a.x + L.b.x) / 2, TOP + 2.2, L.a.z - 1.6), top(L.b, -1)], "red", "cobalt");
  const second = wire(root, tall ? [top(L.b, 1.4), vec(L.b.x + 2.4, TOP + 2.4, -2.4), vec(4.6, TOP + 2.4, 0.6), top(L.c, 2)] : [top(L.b, 1), vec(12.2, TOP + 2.4, -2.4), top(L.c, -1)], "cobalt", "butter");
  const roll = (t: number) => (1 - coast(lin(IN, STOP, t), 0.9)) * L.from, lamp = w.lamp(L.c.x, L.c.z + 3, colour("butter"), 12), cold = w.lamp(L.b.x, L.b.z + 4, colour("cobalt"), 12);
  return {
    root, END, score: [[STOP, "tick"], [PLUG, "steel", 0.5], ...beats(letters.length, RAIN + FALL.lands, EACH, "wood", 0.4), [LAST + FALL.lands, "note"]], lamps: w.lamps, loose: w.loose, dispose: w.dispose,
    set(t) {
      const win = windows[2], away = roll(t), send = (at: number, long: number): [number, number][] => {
        const u = (t - at) / long;
        return u > 0 && u < 1 ? [[u, Math.sin(u * Math.PI) ** 0.4]] : [];
      };
      win.g.position.x = L.c.x + away;
      win.g.rotation.z = 0.03 * ring(t - STOP, 5, 18);
      second.set([...send(PLUG, 0.7), ...send(PLUG + 0.14, 0.7), ...send(PLUG + 0.28, 0.7), ...send(LAST, FALL.lands)], step(JOIN, PLUG, t));
      first.set(send(LAST, FALL.lands));
      let fresh = 0;
      sets.forEach((set, who) => set.forEach((k) => {
        const extra = k.i === letters.length, at = extra ? LAST : who === 2 ? RAIN + k.i * EACH : -9, u = t - at, l = u - FALL.lands;
        k.g.visible = u > 0;
        k.g.position.copy(k.home);
        k.g.position.y += FALL.at(u);
        // The ones for upper lines come down in front of nothing; those for lower lines pass in front of the shelves.
        k.g.position.z += k.line ? 1.55 * (1 - step(0.6, 1, u / FALL.lands)) : 0;
        k.g.scale.setScalar(step(0, 0.12, u));
        const flash = l > 0 ? Math.exp(-l * 2.6) : 0;
        k.glow.value = 0.3 + flash;
        if (who === 2) fresh = Math.max(fresh, flash);
      }));
      windows.forEach((q, i) => {
        q.cursor.visible = i < 2 || t > PLUG;
        const done = step(LAST + FALL.lands - 0.05, LAST + FALL.lands + 0.05, t), rained = i < 2 || t > RAIN + letters.length * EACH + FALL.lands, p = q.place(rained ? 1 + done : 0, rained ? 2 : 0);
        q.cursor.position.copy(p).setX(p.x - PITCH / 2 + 0.16);
        q.blink.value = t > END - 0.4 ? 1.1 : 0.15 + 0.95 * step(-0.2, 0.2, Math.sin(t * 7.5));
        q.shine.value = 0.18 + (i === 2 ? 0.3 * fresh : 0) + 0.25 * Math.exp(-Math.abs(t - LAST - FALL.lands) * 3);
      });
      lamp.value = 0.25 + 0.7 * fresh;
      cold.value = 0.3;
    },
    shots: tall
      ? [see(-1, [0, 3.4, -3], 34, 0.42, 28, 0.1), see(PLUG, [0.4, 3.2, -1], 38, 0.46, 28, 0.02), see(END, [0.2, 2.6, -1], 39, 0.48, 28)]
      : [see(-1, [4, 4, -2], 20, 0.26, 28, 0.1), see(STOP, [5.4, 3.8, -1], 21, 0.26, 28, 0.03), see(RAIN + 1, [6.4, 3.9, 0], 20.4, 0.24, 28, 0), see(END, [5, 3.4, -1], 23, 0.28, 28)],
  };
}

const world: World = { story, closer };
export default world;
