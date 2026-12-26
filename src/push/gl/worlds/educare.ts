import * as THREE from "three";
import { clamp, lin, mix, ring, rng, step } from "../maths";
import { block, chrome, dominoes, fuse, group, paint, put, rod, vec } from "../parts";
import { colour, lacquer, type Colour } from "../set";
import { see } from "../shots";
import { lettering, smallFont, widthOf } from "../type";
import { cascade, coast, drop, getUp, print, row, swing, workshop, type Scene, type World } from "./scene";
import { row as beats, type Hit } from "../score";

/** Lettering for the back of something that falls towards the camera: upside down while it stands, right way up once it is down. */
const BACK = new THREE.Matrix4().makeBasis(vec(1, 0, 0), vec(0, -1, 0), vec(0, 0, -1));
/** The same for something that falls to the right. */
const SIDE = new THREE.Matrix4().makeBasis(vec(0, 1, 0), vec(0, 0, -1), vec(-1, 0, 0));

/** A stack of notes rolls in and is read. A question drops down, four answers stand up, and the right one falls. */
function story(tall: boolean): Scene {
  const w = workshop(), { root } = w, rand = rng(4);
  const L = tall
    ? { cx: 0.8, tower: 2.1, board: [12.6, 5.6], low: 6.9, back: -4.8, card: [5.4, 4.7], spots: [[-3, -1.6, 2.4], [3, -1.6, 2.4], [-3, 3.6, 0], [3, 3.6, 0]], mark: 1.8, gap: 1.46 }
    : { cx: 1.6, tower: 2.5, board: [16.2, 5], low: 4.7, back: -4.4, card: [3.6, 4.3], spots: [[-6.3, 0, 0], [-2.1, 0, 0], [2.1, 0, 0], [6.3, 0, 0]], mark: 2.3, gap: 1.8 };
  const [bw, bh] = L.board, [cw, ch] = L.card, TOP = L.low + bh, tx = L.cx - bw / 2 - 0.25 - L.tower / 2, zb = L.back;

  // ---------- the push arrives, and the notes roll in ----------
  const CART = 2.9, stop = tx - L.tower / 2 - CART / 2 - 0.12, from = stop - (tall ? 5.4 : 4.6);
  const arrive = row([vec(from - 9.4, 0, zb + 5), vec(from - 6.4, 0, zb + 1.4), vec(from - 1.95, 0, zb)], { h: 1.9, t: 0.36, gap: 1.02, beat: 0.1, start: 0.25, last: (t) => pushed(t) });
  const GO = arrive.end - 0.02, ARRIVE = GO + 1.05, touching = 0.45, flat = drop(1.9, 5);
  const pushed = (t: number) => (t < GO ? touching * lin(GO - 0.1, GO, t) : Math.min(Math.PI / 2, touching + flat(t - GO)));
  const red = dominoes(arrive.list, arrive.size, root);
  const cart = group(root, from, 0, zb);
  put(block(CART, 0.36, 3.1, 0.14), paint("red"), cart, 0, 0.72, 0);
  const wheels = [-0.95, 0.95].map((x) => {
    const axle = group(cart, x, 0.4, 0);
    for (const z of [-1.25, 1.25]) {
      put(rod(0.4, 0.26).rotateX(Math.PI / 2), paint("ink"), axle, 0, 0, z);
      put(block(0.12, 0.5, 0.3, 0.05), paint("butter"), axle, 0, 0, z);
    }
    return fuse(axle);
  });
  const SHEETS = 7, READ = 4, THIN = 0.17, lines = paint("cobalt", { roughness: 0.8, clearcoat: 0 });
  const sheets = Array.from({ length: SHEETS }, (_, i) => {
    const g = group(cart, 0, 0.9 + THIN * (i + 0.5), 0);
    put(block(2.3, THIN * 0.82, 2.8, 0.05), paint("cream", { roughness: 0.7, clearcoat: 0.1 }), g);
    for (let k = 0; k < 6; k++) put(new THREE.BoxGeometry(0.1, 0.02, k === 5 ? 1.2 : 2.2 - rand() * 0.4), lines, g, -0.85 + k * 0.33, THIN * 0.42, k === 5 ? 0.5 : 0);
    g.rotation.y = (rand() - 0.5) * 0.16;
    return { g: fuse(g), y: g.position.y, turn: g.rotation.y };
  });
  const feed = (k: number) => ARRIVE + 0.22 + k * 0.2, FED = feed(READ);

  // ---------- the tower that reads them ----------
  const tower = group(root, tx, 0, zb), high = TOP + 0.95;
  put(block(L.tower, high, 3.6, 0.3), paint("ink"), tower, 0, high / 2, 0);
  put(block(0.2, 1.7, 3.3, 0.08), paint("cream"), tower, -L.tower / 2 - 0.02, 1.45, 0);
  put(block(0.1, 1.24, 2.96, 0.04), paint("#0b1140"), tower, -L.tower / 2 - 0.1, 1.45, 0);
  fuse(tower);
  const N = 5, dots = Array.from({ length: N }, (_, i) => {
    const glow = { value: 0 }, m = put(new THREE.SphereGeometry(0.44, 28, 18), w.keep(lacquer("butter", {}, { glow })), root, tx, mix(2.2, high - 1.5, i / (N - 1)), zb + 1.8);
    return { m, glow, t: ARRIVE + 0.34 + i * 0.2 };
  });
  const DROP = FED + 0.3;
  put(rod(0.2, bw + 1.2).rotateZ(Math.PI / 2), chrome, root, L.cx + 0.1, TOP + 0.3, zb);
  put(rod(0.2, TOP + 0.6), chrome, root, L.cx + bw / 2 + 0.55, (TOP + 0.6) / 2, zb);
  put(rod(0.62, 0.16, 0.56), chrome, root, L.cx + bw / 2 + 0.55, 0.08, zb);
  if (tall) put(block(bw + 0.4, L.spots[0][2], 5, 0.24), paint("mint"), root, L.cx, L.spots[0][2] / 2, L.spots[0][1] - 2.1);

  // ---------- the question ----------
  const hang = group(root, L.cx, TOP + 0.3, zb), shine = { value: 0 };
  const plate = w.keep(lacquer("cream", { roughness: 0.5, clearcoat: 0.4 }, { glow: shine }));
  put(block(bw, bh, 0.42, 0.16), plate, hang, 0, -0.3 - bh / 2, 0);
  for (const x of [-bw * 0.36, bw * 0.36]) put(block(0.5, 0.7, 0.62, 0.12), paint("red"), hang, x, -0.12, 0);
  const inkFlat = paint("ink", { roughness: 0.85, clearcoat: 0 }), redFlat = paint("red", { roughness: 0.85, clearcoat: 0 });
  const ask = ["What makes the", "next domino fall?"], size = (bw - 1.5) / Math.max(...ask.map((x) => widthOf(x, 1)));
  put(lettering("A sample question", tall ? 0.66 : 0.6, { face: smallFont }), redFlat, hang, -bw / 2 + 0.75, -1.12, 0.225).castShadow = false;
  ask.forEach((x, i) => (put(lettering(x, size, { curve: 9 }), inkFlat, hang, -bw / 2 + 0.72, -bh * 0.5 - i * size * 1.42, 0.225).castShadow = false));
  const sway = swing(bh, 1.78), breeze = w.sway(L.cx, L.low + bh * 0.3, zb, 0.5);

  // ---------- the answers ----------
  const say: [string, string[], Colour][] = [["A", ["The floor"], "sky"], ["B", ["The table"], "butter"], ["C", ["The one", "before"], "pink"], ["D", ["Good luck"], "lilac"]];
  const RIGHT = 2, THICK = 0.46, UP = DROP + 0.85;
  const cards = say.map(([letter, text, c], i) => {
    const [x, z, y] = L.spots[i], o = group(root, L.cx + x, y, z), glow = { value: 0 }, m = group(o);
    put(block(cw, ch, THICK, 0.2), w.keep(lacquer(c, { roughness: 0.45, clearcoat: 0.6 }, { glow })), m, 0, ch / 2, 0);
    const big = tall ? 1.75 : 1.5, small = Math.min(tall ? 0.72 : 0.6, (cw - 0.8) / Math.max(...text.map((q) => widthOf(q, 1, { face: smallFont }))));
    for (const back of i === RIGHT ? [false, true] : [false]) {
      const face = group(m);
      put(lettering(letter, big, { curve: 10 }), inkFlat, face, -cw / 2 + 0.4, ch / 2 - 0.45 - big * 0.52, 0);
      text.forEach((q, k) => put(lettering(q, small, { face: smallFont }), inkFlat, face, -cw / 2 + 0.42, ch / 2 - 0.7 - big * 1.22 - k * small * 1.4, 0));
      face.children.forEach((q) => (q.castShadow = false));
      if (back) face.applyMatrix4(BACK);
      face.position.set(0, ch / 2, back ? -THICK / 2 - 0.012 : THICK / 2 + 0.012);
    }
    return { o, m, z, glow, up: UP + i * 0.24, hop: UP + 1.75 + i * 0.42, sway: w.sway(L.cx + x, y + ch * 0.6, z) };
  });
  const right = cards[RIGHT], FALL = right.hop + 1.15, tip = drop(ch, 0.35, Math.PI / 2 - 0.075, 0.12);

  // ---------- and the marks ----------
  const mh = L.mark, mt = 0.4, mw = tall ? 1.7 : 2, sh = 1.4, st = 0.28, X = right.o.position.x, Z = right.z;
  const z0 = Z + ch * 0.86, a0 = Math.atan2(z0 - Z - THICK / 2, sh);
  let HIT = FALL;
  while (tip(HIT - FALL) < a0) HIT += 1 / 480;
  const line = Z + ch + (tall ? 1.5 : 1.65), first = X + (tall ? 2.7 : 3), M = Array.from({ length: 5 }, (_, i) => first + 0.55 + i * L.gap);
  const bend = tall ? [vec(X, 0, z0), vec(X + 0.35, 0, z0 + 1.1), vec(X + 1.4, 0, line - 0.1), vec(first - 0.55, 0, line)] : [vec(X, 0, z0), vec(X + 0.3, 0, z0 + 1.2), vec(X + 1.5, 0, line - 0.15), vec(first - 0.6, 0, line)];
  const small = row(bend, { h: sh, t: st, gap: 0.74, beat: 0.085, start: HIT, last: (t) => count(t)[0] }), many = small.list.length;
  const hits = [small.hits[many - 1], ...M.map((_, i) => small.end + i * 0.21)], last = drop(mh, 2.4);
  const count = cascade([{ h: sh, t: st, s: M[0] - (first - 0.58) + (mt - st) / 2 }, ...M.map(() => ({ h: mh, t: mt, s: L.gap }))], hits, (t) => last(t - hits[5]));
  const chain = dominoes(small.list, small.size, root);
  const marks = M.map((x, i) => {
    const glow = { value: 0 }, hinge = group(root, x + mt / 2, 0, line);
    put(block(mt, mh, mw, 0.13), w.keep(lacquer("butter", { roughness: 0.42, clearcoat: 0.6 }, { glow })), hinge, -mt / 2, mh / 2, 0);
    put(lettering(`${i + 1}`, 1.25, { align: "middle", curve: 10 }).applyMatrix4(SIDE), inkFlat, hinge, -mt - 0.012, mh * 0.56, 0).castShadow = false;
    return { hinge, glow };
  });
  const DONE = hits[5] + 0.7, END = DONE + 0.9;

  const warm = w.lamp(L.cx, zb + 3, colour("cream"), 15), pinkLamp = w.lamp(X, Z + 3, colour("pink"), 10), gold = w.lamp(first + 2 * L.gap, line, colour("butter"), 12);
  return {
    root, END, score: [[ARRIVE, "thud", 0.4], ...beats(5, ARRIVE + 0.22, 0.2, "tick"), [DROP, "note"], [UP, "note"], [FALL, "thud", 0.4], ...hits.slice(1).map((t): Hit => [t, "wood"]), [DONE, "bell", 0.6]], lamps: w.lamps, loose: w.loose, seen: [], dispose: w.dispose,
    set(t) {
      red.set(t);
      const k = lin(GO, ARRIVE, t), go = coast(k, 0.75);
      cart.position.x = mix(from, stop, go) - 0.16 * ring(t - ARRIVE, 9, 26);
      wheels.forEach((q) => (q.rotation.z = -((stop - from) * go) / 0.4));
      sheets.forEach((q, i) => {
        // The lowest sheet goes first, and the pile comes down after it. All of them slide a little when the cart stops.
        const into = lin(feed(i), feed(i) + 0.26, t), gone = i < READ, below = sheets.slice(0, Math.min(i, READ)).reduce((a, _, j) => a + step(feed(j) + 0.16, feed(j) + 0.34, t), 0);
        q.g.position.set((gone ? into * into * 3.1 : 0) + 0.11 * (i / SHEETS) * step(ARRIVE, ARRIVE + 0.12, t), q.y - below * THIN, 0);
        q.g.rotation.y = q.turn * (gone ? 1 - into : 1);
        q.g.visible = !gone || into < 1;
      });
      dots.forEach((q) => {
        const u = t - q.t;
        q.glow.value = u > 0 ? 1.3 * Math.exp(-u * 0.8) + 0.5 : 0;
        q.m.scale.setScalar(u > 0 ? 1 + 0.45 * Math.exp(-u * 5) * Math.sin(Math.min(u * 14, Math.PI)) : 0.72);
      });
      hang.rotation.x = sway(t - DROP) - breeze.z * 0.4;
      shine.value = 0.34 * step(DROP + 0.1, DROP + 0.9, t);
      cards.forEach((q, i) => {
        const up = getUp(t - q.up), lift = up <= 0 ? up * (Math.PI / 2) : up * 1.4, bob = t - q.hop, over = i === RIGHT ? tip(t - FALL) : 0;
        // The right one cannot stand still, and in the end it goes.
        const shaky = i === RIGHT ? 0.07 * step(q.hop + 0.3, FALL, t) * Math.sin((t - q.hop) * 11) * (1 - step(FALL - 0.12, FALL, t)) : 0;
        const a = lift + over + shaky + q.sway.z, edge = a > 0 ? THICK / 2 : -THICK / 2;
        q.m.position.z = -edge;
        q.o.position.z = q.z + edge;
        q.o.rotation.set(a, 0, -q.sway.x);
        q.o.position.y = L.spots[i][2] + (bob > 0 && bob < 0.34 ? 0.42 * Math.sin((bob / 0.34) * Math.PI) : 0);
        const lit = step(q.up, q.up + 0.3, t);
        q.glow.value = lit * (0.42 + 0.5 * Math.exp(-Math.max(0, bob) * 4) * step(0, 0.05, bob)) * (i === RIGHT ? 1 + 0.9 * step(HIT, HIT + 0.2, t) : mix(1, 0.6, step(HIT, HIT + 0.4, t)));
      });
      chain.set(t);
      const leans = count(t);
      marks.forEach((q, i) => {
        q.hinge.rotation.z = -leans[i + 1];
        q.glow.value = 1.05 * clamp((leans[i + 1] - 0.1) * 2) * (1 + 0.8 * Math.exp(-Math.max(0, t - hits[i + 1] - 0.3) * 4));
      });
      warm.value = shine.value * 1.5;
      pinkLamp.value = right.glow.value * 0.8;
      gold.value = marks.reduce((a, q) => a + q.glow.value, 0) / 5;
    },
    shots: tall
      ? [see(-1, [L.cx, 0, 0], 70, 1.3, 28, 0.25), see(GO - 0.3, [from + 1.5, -0.5, zb + 1], 30, 0.42, 30, 0.12), see(ARRIVE + 0.2, [stop + 2.4, 0.4, zb], 30, 0.36, 30, 0.04), see(DROP + 0.5, [0, 4.4, zb + 2], 37, 0.38, 29), see(UP + 1, [0, 1.6, 1], 39, 0.43, 28), see(FALL, [0, 1.4, 2], 38, 0.44, 28), see(small.end, [0.2, 0.9, 4], 37, 0.46, 28), see(DONE, [-0.1, 0.4, 3], 39.4, 0.46, 28), see(END, [-0.1, 0.3, 3], 39.8, 0.46, 28)]
      : [see(-1, [-6, 0, 0], 42, 1.25, 28, 0.3), see(GO - 0.25, [from + 0.8, 0.2, zb + 1], 15, 0.32, 30, 0.16), see(ARRIVE + 0.2, [stop + 2.6, 1.2, zb], 15.5, 0.25, 30, 0.08), see(DROP - 0.1, [L.cx - 1.4, 4.7, zb + 1], 21, 0.2, 29, 0.02), see(UP + 0.8, [L.cx - 0.2, 2.9, -1], 19.6, 0.24, 28), see(FALL, [L.cx + 0.6, 2.6, 0], 18.4, 0.26, 28), see(small.end + 0.2, [4.2, 2.3, 2], 18, 0.29, 28, -0.03), see(DONE, [3.4, 3.1, 0], 19.4, 0.26, 28), see(END, [3.4, 3.1, 0], 19.7, 0.26, 28)],
  };
}

/** The student's answers come in any order, find their number in the key, and stand up one tile for every mark. */
function closer(tall: boolean): Scene {
  const w = workshop(), { root } = w;
  const L = tall ? { cx: 0, lane: 3.75, card: 3.2, tile: 2.3, step: 1.24 } : { cx: 7.4, lane: 4.4, card: 3.6, tile: 2.6, step: 1.3 };
  const x = (i: number) => L.cx + (i - 1.5) * L.lane, RACK = 1.1, KEY = 5, ZK = -3.4, RAIL = 0.6, wide = L.lane * 4 + 0.4;
  put(block(wide, RACK, 3, 0.2), paint("ink"), root, L.cx, RACK / 2, ZK + 0.35);
  // Navy, not steel: on a desktop it passes behind the cream heading.
  put(rod(0.09, 70).rotateZ(Math.PI / 2), paint("ink"), root, L.cx - 20, 0.09, RAIL);

  // ---------- what the student wrote: three answers, out of order, and one left out ----------
  const wrote = [{ n: 3, marks: 4, c: "pink" }, { n: 1, marks: 5, c: "sky" }, { n: 4, marks: 3, c: "lilac" }] as const, MISSING = 1, H = 3.1, T = 0.36;
  const sheets = wrote.map((a, k) => {
    const start = 0.35 + k * 1.15, glow = { value: 0 }, o = group(root), m = group(o), i = a.n - 1, to = x(i), from = x(0) - (tall ? 13 : 19) - k;
    put(block(L.card - 0.5, H, T, 0.16), w.keep(lacquer(a.c, { roughness: 0.45, clearcoat: 0.6 }, { glow })), m, 0, H / 2, 0);
    print(`${a.n}`, 1.15, m, -L.card / 2 + 0.62, H - 0.95, T / 2 + 0.012);
    for (let q = 0; q < 3; q++) put(new THREE.BoxGeometry((L.card - 1.4) * [1, 0.86, 0.6][q], 0.09, 0.02), paint("ink", { roughness: 0.85, clearcoat: 0 }), m, -L.card / 2 + 0.65 + ((L.card - 1.4) * [1, 0.86, 0.6][q]) / 2, H - 1.85 - q * 0.36, T / 2 + 0.01).castShadow = false;
    return { ...a, i, o, m, glow, start, there: start + 1.15, home: start + 1.55, from, to, sway: w.sway(to, RACK + 2, ZK + 1, 0.8) };
  });
  const HOME = sheets.map((s) => s.home), NONE = HOME[2] + 0.55, TOTAL = NONE + 0.8, END = TOTAL + 1.7;

  // ---------- the key, always in order ----------
  const keys = [0, 1, 2, 3].map((i) => {
    const glow = { value: 0 }, m = group(root, x(i), RACK, ZK);
    put(block(L.card, KEY, 0.42, 0.18), w.keep(lacquer("cream", { roughness: 0.5, clearcoat: 0.4 }, { glow })), m, 0, KEY / 2, 0);
    print(`${i + 1}`, 1.15, m, -L.card / 2 + 0.38, KEY - 0.95, 0.222, { ink: "red" });
    return { glow, m, at: sheets.find((s) => s.i === i)?.home ?? NONE };
  });
  const none = group(root, x(MISSING), RACK + 0.02, ZK + 0.95);
  put(block(L.card - 0.5, 1.5, 0.3, 0.12), paint("cream"), none, 0, 0.75, 0);
  print("No answer", (L.card - 0.9) / widthOf("No answer", 1, { face: smallFont }), none, 0, 0.75, 0.165, { small: true, align: "middle" });

  // ---------- up to five marks for each ----------
  const tiles = [0, 1, 2, 3].flatMap((i) => {
    const s = sheets.find((q) => q.i === i);
    return Array.from({ length: 5 }, (_, k) => {
      const got = !!s && k < s.marks, glow = { value: 0 }, m = group(root, x(i), 0, 1.7 + k * L.step);
      // Face down, all of them look the same.
      put(block(L.tile, 1.5, 0.16, 0.07), paint("#3a9b72", { roughness: 0.6, clearcoat: 0.3 }), m, 0, 0.75, -0.07);
      if (got) put(block(L.tile - 0.02, 1.48, 0.16, 0.07), w.keep(lacquer("butter", {}, { glow })), m, 0, 0.75, 0.06);
      return { m, glow, at: got ? s!.home + 0.25 + k * 0.13 : 1e9 };
    });
  });
  const board = group(root, L.cx, RACK, ZK - 1.4), shine = { value: 0 }, bw = tall ? 12.6 : 14.4;
  put(block(bw, 3, 0.42, 0.2), w.keep(lacquer("red", { roughness: 0.45 }, { glow: shine })), board, 0, KEY + 1.75, 0);
  for (const s of [-1, 1]) put(rod(0.16, KEY + 1), chrome, board, s * bw * 0.36, (KEY + 1) / 2, 0);
  const sum = sheets.reduce((a, s) => a + s.marks, 0);
  print(`${sum} out of 20`, (bw - 1.8) / widthOf("12 out of 20", 1), board, 0, KEY + 1.75, 0.225, { ink: w.keep(lacquer("cream", { roughness: 0.8, clearcoat: 0 }, { glow: shine })), align: "middle" });

  const lamp = w.lamp(L.cx, 4, colour("butter"), 16);
  return {
    root, END, score: [...HOME.map((t): Hit => [t, "wood", 0.7]), [NONE, "thud", 0.3], [TOTAL, "bell", 0.6]], lamps: w.lamps, loose: w.loose, dispose: w.dispose,
    set(t) {
      sheets.forEach((s) => {
        const k = coast(lin(s.start, s.there, t), 0.8), dock = step(s.there, s.home, t), u = t - s.home;
        s.o.position.set(mix(s.from, s.to, k), RACK * dock + 0.5 * Math.sin(dock * Math.PI), mix(RAIL, ZK + 0.95, dock));
        // Leans back while it speeds along, forward as it stops, and rests against the key.
        s.o.rotation.set(-0.12 * dock + s.sway.z, 0, 0.16 * (1 - k) * step(s.start, s.start + 0.15, t) - 0.1 * ring(t - s.there + 0.1, 6, 16) - s.sway.x);
        s.o.visible = t > s.start;
        s.glow.value = 0.45 + (u > 0 ? 0.7 * Math.exp(-u * 3) : 0);
      });
      keys.forEach((q, i) => {
        const u = t - q.at;
        q.glow.value = 0.3 + (u > 0 && i !== MISSING ? 0.5 * Math.exp(-u * 2.4) + 0.12 : 0);
        q.m.position.y = RACK + (u > 0 && i !== MISSING ? 0.22 * Math.max(0, ring(u, 6, 18)) : 0);
      });
      none.rotation.x = (getUp(t - NONE, 0.34) * Math.PI) / 2;
      none.visible = t > NONE;
      let lit = 0;
      tiles.forEach((q) => {
        const up = getUp(t - q.at, 0.3);
        q.m.rotation.x = up <= 0 ? (-up * Math.PI) / 2 : -up;
        q.m.position.y = 0.13 * clamp(-up);
        q.glow.value = up > -1 ? 0.75 + 0.8 * Math.exp(-(t - q.at) * 4) : 0;
        lit += q.glow.value / 12;
      });
      lamp.value = lit;
      board.position.y = mix(-KEY - 3.4, RACK, 1 - (1 - lin(TOTAL, TOTAL + 0.55, t)) ** 3) + 0.25 * ring(t - TOTAL - 0.5, 6, 15);
      shine.value = 0.6 * step(TOTAL, TOTAL + 0.5, t);
    },
    shots: tall
      ? [see(-1, [-1, 2.2, 0], 32, 0.42, 28, 0.14), see(NONE, [0, 0.6, 1.4], 36, 0.54, 28, 0.04), see(END, [0, -0.6, 1.4], 38, 0.54, 28)]
      : [see(-1, [0.6, 2.8, 0], 18, 0.4, 28, 0.12), see(HOME[1], [1, 2.8, 0.6], 19, 0.45, 28, 0.06), see(TOTAL, [1.2, 3.5, 0.8], 20.6, 0.48, 28), see(END, [1.2, 3.5, 0.8], 20.9, 0.48, 28)],
  };
}

const world: World = { story, closer };
export default world;
