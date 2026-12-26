import * as THREE from "three";
import { G, lin, mix, ring, step } from "../maths";
import { bar, block, chrome, dominoes, fuse, group, paint, put, rod, vec } from "../parts";
import { colour, lacquer, type Colour } from "../set";
import { see } from "../shots";
import { chalk, coast, fit, plunge, pop, print, row, workshop, type Scene, type Shop, type World } from "./scene";
import { type Hit } from "../score";

/** Three phones from the project's own data file. */
const PHONES = [
  { name: "OnePlus 12R", stars: "4.6", price: 39095, c: "sky" },
  { name: "iPhone 13", stars: "4.7", price: 52999, c: "pink" },
  { name: "Redmi 10 Power", stars: "4.2", price: 9799, c: "cobalt" },
] as const;
const rupees = (n: number) => "₹" + n.toLocaleString("en-IN");

/** A phone seen from the back, its middle at the origin. */
function phone(w: Shop, parent: THREE.Object3D, c: Colour) {
  const g = group(parent), glow = { value: 0.3 };
  put(block(1.75, 3.5, 0.36, 0.17), w.keep(lacquer(c, { roughness: 0.3, clearcoat: 0.9 }, { glow })), g);
  put(block(0.86, 1.02, 0.12, 0.05), paint("ink"), g, -0.3, 1.05, 0.2);
  for (const y of [-0.24, 0.24]) put(rod(0.19, 0.1).rotateX(Math.PI / 2), chrome, g, -0.42, 1.05 + y, 0.27);
  put(rod(0.08, 0.08).rotateX(Math.PI / 2), paint("butter"), g, -0.08, 1.05, 0.27);
  return { g, glow };
}

/** A trolley facing +x, standing on the floor. */
function trolley(parent: THREE.Object3D) {
  const g = group(parent), cage = group(g), LOW = 1.95, HIGH = 4.2;
  /** A point on the basket: `u` along it, `s` which side, `k` how high up. */
  const on = (u: number, s: number, k: number) => vec(mix(mix(-1.9, 1.9, u), mix(-2.7, 2.5, u), k), mix(LOW, HIGH, k), s * mix(1, 1.42, k));
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 8; i++) bar(on(i / 8, s, 0), on(i / 8, s, 1), 0.045, chrome, cage);
    for (const k of [0, 0.33, 0.66, 1]) bar(on(0, s, k), on(1, s, k), k === 1 ? 0.1 : k ? 0.045 : 0.08, chrome, cage);
    bar(on(0, s, 1), vec(-3.5, 4.95, s * 1.3), 0.1, chrome, cage);
    bar(on(0.02, s, 0), vec(-2.05, 0.62, s * 1.05), 0.1, chrome, cage);
    bar(vec(-2.05, 0.62, s * 1.05), vec(1.95, 0.62, s * 0.85), 0.1, chrome, cage);
    bar(vec(1.95, 0.62, s * 0.85), on(0.86, s, 0), 0.1, chrome, cage);
  }
  for (const u of [0, 1]) {
    for (const k of [0, 0.33, 0.66, 1]) bar(on(u, -1, k), on(u, 1, k), k === 1 ? 0.1 : 0.045, chrome, cage);
    for (const s of [-0.5, 0, 0.5]) bar(on(u, s, 0), on(u, s, 1), 0.045, chrome, cage);
  }
  for (let i = 1; i < 8; i++) bar(on(i / 8, -1, 0), on(i / 8, 1, 0), 0.045, chrome, cage);
  bar(vec(-3.5, 4.95, -1.5), vec(-3.5, 4.95, 1.5), 0.2, paint("red"), cage);
  fuse(cage);
  const wheels = [[-2.05, 1.05], [-2.05, -1.05], [1.95, 0.85], [1.95, -0.85]].map(([x, z]) => {
    const wheel = group(g, x, 0.46, z);
    put(rod(0.46, 0.28).rotateX(Math.PI / 2), paint("ink"), wheel);
    put(block(0.5, 0.12, 0.32, 0.04), chrome, wheel);
    return wheel;
  });
  return { g, wheels, LOW };
}

/** A web page standing on the floor, with a bar along its top. */
function page(w: Shop, parent: THREE.Object3D, W: number, H: number, name: string) {
  const g = group(parent), shine = { value: 0.25 };
  put(block(W, H, 0.55, 0.26), w.keep(lacquer("cream", { roughness: 0.55, clearcoat: 0.4 }, { glow: shine })), g, 0, H / 2, 0);
  put(block(W, 1.15, 0.7, 0.24), paint("ink"), g, 0, H - 0.57, 0);
  (["red", "butter", "mint"] as const).forEach((c, i) => put(rod(0.19, 0.1).rotateX(Math.PI / 2), paint(c), g, -W / 2 + 0.75 + i * 0.58, H - 0.57, 0.37));
  print(name, 0.6, g, W / 2 - 0.6, H - 0.57, 0.362, { align: "right", ink: "cream" });
  return { g, shine };
}

/** A trolley rolls past a shop's page. A phone hops out of every card it passes, and the total adds up. */
function story(tall: boolean): Scene {
  const w = workshop(), { root } = w;
  const L = tall ? { page: vec(0, 0, -5.4), from: -13, to: 2.7, lane: 1.6, sign: vec(0, 11.4, -5.6) } : { page: vec(0.2, 0, -4.4), from: -14.5, to: 11.6, lane: -0.7, sign: vec(12.1, 7.7, -5.2) };
  const W = 12.8, H = 8.7, front = page(w, root, W, H, "ShopCart"), CARD = 3.8, cx = (i: number) => (i - 1) * 4.1;
  front.g.position.copy(L.page);
  const back = paint("#dfe9fb", { roughness: 0.7, clearcoat: 0.2 }), mint = w.keep(lacquer("mint", { roughness: 0.5 }, { glow: { value: 0.45 } }));
  const cards = PHONES.map((p, i) => {
    put(block(CARD, 6.7, 0.2, 0.09), back, front.g, cx(i), 3.75, 0.24);
    print(p.name, fit(p.name, CARD - 0.5, 0.5, true), front.g, cx(i), 1.98, 0.352, { small: true, align: "middle" });
    print(rupees(p.price), fit(rupees(p.price), CARD - 0.7, 0.6), front.g, cx(i), 1.12, 0.352, { align: "middle" });
    const added = group(front.g, cx(i), 4.8, 0.42);
    put(block(2.9, 1.15, 0.22, 0.1), mint, added);
    print("Added", 0.62, added, 0, 0, 0.122, { small: true, align: "middle" });
    return { added };
  });

  // ---------- the push sends the trolley off ----------
  const h = 2.1, th = 0.4, rear = L.from - 2.6;
  const arrive = row(tall ? [vec(rear - 3.4, 0, L.lane + 6), vec(rear - 2.8, 0, L.lane + 3), vec(rear - 1.8, 0, L.lane + 0.8), vec(rear, 0, L.lane)] : [vec(rear - 9.6, 0, L.lane - 3.4), vec(rear - 6, 0, L.lane - 2), vec(rear - 3, 0, L.lane - 0.4), vec(rear, 0, L.lane)], { h, t: th, gap: 1.12, beat: 0.1, start: 0.2 });
  const chain = dominoes(arrive.list, arrive.size, root), GO = arrive.end - 0.02, LONG = tall ? 5.4 : 6.3, STOP = GO + LONG, cart = trolley(root);
  const roll = (t: number) => coast(lin(GO, STOP, t), 0.93) * (L.to - L.from);
  cart.g.position.z = L.lane;

  // ---------- phones into the trolley ----------
  const FALL = 0.72, HOP = 0.3, slots = [{ x: -1.05, z: 0.22, a: 0.16 }, { x: 0.1, z: -0.2, a: -0.1 }, { x: 1.2, z: 0.24, a: -0.24 }];
  const phones = PHONES.map((p, i) => {
    const goal = Math.min(L.page.x + cx(i), L.to - 0.25 + (i - 2) * 0.4);
    let at = GO;
    while (L.from + roll(at) < goal && at < STOP + 2) at += 1 / 240;
    // On the phone the first two would otherwise come too close together.
    const made = phone(w, root, p.c), s = slots[i], from = vec(L.page.x + cx(i), 4.85, L.page.z + 0.62), into = vec(L.from + roll(at) + s.x, cart.LOW + 1.78, L.lane + s.z);
    return { ...made, ...s, i, at, from, into, up: (into.y - from.y + (G * FALL * FALL) / 2) / FALL, sway: w.sway(L.to + s.x, 4, L.lane, 0.5) };
  });

  // ---------- the total ----------
  const sums = [0, ...PHONES.map((_, i) => PHONES.slice(0, i + 1).reduce((s, p) => s + p.price, 0))], STEPS = 7, NW = tall ? 9.4 : 8.6, NH = 3.1, shine = { value: 0.3 };
  const sign = group(root, L.sign.x, L.sign.y, L.sign.z), bright = w.keep(lacquer("butter", { roughness: 0.6, clearcoat: 0.2 }, { glow: shine })), size = fit(rupees(101893), NW - 1.3, 1.5);
  put(block(NW, NH, 0.55, 0.22), paint("ink"), sign);
  for (const s of [-1, 1]) put(rod(0.18, L.sign.y), chrome, sign, s * NW * 0.36, -L.sign.y / 2, -0.3);
  print("Total", 0.62, sign, -NW / 2 + 0.65, 0.88, 0.282, { small: true, ink: "cream" });
  const faces = [0, 1, 2].flatMap((i) => Array.from({ length: STEPS }, (_, k) => ({ at: phones[i].at + 0.05 + k * 0.05, n: Math.round(mix(sums[i], sums[i + 1], (k + 1) / STEPS)) })));
  const numbers = [{ at: -9, n: 0 }, ...faces].map((f) => ({ ...f, m: print(rupees(f.n), size, sign, NW / 2 - 0.65, -0.5, 0.282, { ink: bright, align: "right" }) }));
  const END = STOP + 1.7;

  const glow = w.lamp(L.to, L.lane + 2, colour("pink"), 12), wide = w.lamp(L.page.x, L.page.z + 3, colour("cream"), 13);
  const nudge = w.sway(L.page.x, H, L.page.z, 0.25);
  return {
    root, END, score: [...phones.map((p): Hit => [p.at, "wood", 0.7]), ...phones.map((p): Hit => [p.at + 0.1, "glass"]), [STOP, "bell", 0.7]], lamps: w.lamps, loose: w.loose, dispose: w.dispose,
    set(t) {
      chain.set(t);
      const s = roll(t), x = L.from + s, thump = phones.reduce((n, p) => n + ring(t - p.at, 9, 36), 0), halt = ring(t - STOP + 0.1, 3.4, 15);
      cart.g.position.x = x;
      cart.g.position.y = -0.04 * thump;
      cart.g.rotation.z = -0.022 * halt + 0.012 * thump;
      cart.wheels.forEach((q) => (q.rotation.z = -s / 0.46));
      cart.g.updateMatrixWorld();
      let hot = 0;
      phones.forEach((p) => {
        const r = p.at - FALL, u = t - r, l = t - p.at, { g } = p;
        if (u < 0) {
          // Leans out of its card before it jumps.
          const k = step(-HOP, 0, u);
          g.position.copy(p.from).add(vec(0, 0.12 * k, 0.35 * k));
          g.rotation.set(0.3 * k + nudge.z * 0.4, 0, -nudge.x * 0.4);
        } else if (l < 0) {
          const k = u / FALL;
          g.position.lerpVectors(p.from, p.into, k).setY(p.from.y + p.up * u - (G * u * u) / 2 + 0.12 * (1 - k));
          g.position.z += 0.35 * (1 - k);
          g.rotation.set(mix(0.3, Math.PI * 2, k * k * (2 - k)), 0, p.a * k);
        } else {
          const j = 0.25 * ring(l, 6, 20) + 0.6 * halt * 0.3;
          g.position.set(p.x + 0.1 * j, cart.LOW + 1.78 + 0.16 * Math.max(0, ring(l, 7, 22)), p.z).applyMatrix4(cart.g.matrixWorld);
          g.rotation.set(p.sway.z * 0.5, 0, p.a + 0.14 * j - p.sway.x * 0.6);
        }
        const flash = l > 0 ? Math.exp(-l * 2) : 0;
        hot = Math.max(hot, flash);
        p.glow.value = 0.32 + 0.35 * step(r - HOP, r, t) * (1 - step(p.at, p.at + 0.6, t)) + 0.5 * flash;
        const k = pop((t - r - 0.35) / 0.34);
        cards[p.i].added.visible = t > r + 0.35;
        cards[p.i].added.scale.setScalar(k);
      });
      const now = numbers.reduce((n, f, i) => (t >= f.at ? i : n), 0);
      numbers.forEach((f, i) => (f.m.visible = i === now));
      shine.value = 0.55 + 0.6 * hot + 0.4 * Math.exp(-Math.abs(t - STOP - 0.3) * 4);
      sign.rotation.z = 0.01 * thump;
      front.g.rotation.set(nudge.z * 0.15, 0, -nudge.x * 0.15);
      glow.value = 0.35 * step(phones[0].at, phones[0].at + 0.2, t) + 0.7 * hot;
      wide.value = 0.35;
    },
    shots: tall
      ? [see(-1, [-8, 0, 0], 32, 0.9, 28, -0.2), see(GO, [-3, 3.4, -1], 30, 0.36, 29, -0.14), see(phones[0].at, [-0.4, 4.4, -2], 31, 0.34, 28, -0.05), see(STOP, [0.1, 4, -2], 32, 0.38, 28, 0.02), see(END, [0.1, 3.7, -2], 33, 0.4, 28)]
      : [see(-1, [-16, 0, 0], 20, 0.8, 28, -0.3), see(GO, [-9, 3, 0], 17.6, 0.28, 29, -0.16), see(phones[0].at, [-1.6, 3.7, 0], 18, 0.24, 28, -0.07), see(phones[2].at, [3.2, 3.6, 0], 18.4, 0.24, 28, 0.03), see(STOP, [4, 3.4, 0], 20, 0.26, 28, 0.03), see(END, [4.4, 3, 0], 21.4, 0.28, 28)],
  };
}

/** A blade goes down a page. What it scrapes off lands in the right column of a table. */
function closer(tall: boolean): Scene {
  const w = workshop(), { root } = w, ROW = 2.5, W = 8.8, H = ROW * 3 + 1.7;
  const L = tall ? { page: vec(0, 6.3, -4.4), table: vec(0, 0, 1.4) } : { page: vec(1.2, 0, -2.6), table: vec(12.8, 0, -2.2) };
  const from = page(w, root, W, H, "Flipkart");
  from.g.position.copy(L.page);
  if (tall) for (const s of [-1, 1]) put(rod(0.2, L.page.y + 0.4), chrome, root, s * 3.4, L.page.y / 2, L.page.z - 0.1);

  // ---------- the table: a header, and three empty rows ----------
  const COLS = [{ name: "title", w: 4.9 }, { name: "stars", w: 1.9 }, { name: "price", w: 3.3 }], GAP = 0.16, TW = COLS.reduce((s, c) => s + c.w + GAP, 0.5), CELL = 1.32, FOOT = 0.75, TH = CELL * 4 + 0.5;
  const table = group(root, L.table.x, 0, L.table.z), tx = COLS.map((c, i) => -TW / 2 + 0.25 + GAP / 2 + COLS.slice(0, i).reduce((s, q) => s + q.w + GAP, 0) + c.w / 2), ty = (r: number) => FOOT + 0.25 + CELL * (3 - r) - CELL / 2;
  put(block(TW, TH, 0.5, 0.22), paint("ink"), table, 0, FOOT + TH / 2, 0);
  put(block(TW - 0.6, FOOT + 0.1, 1.7, 0.2), paint("ink"), table, 0, FOOT / 2, 0);
  const hole = paint("#0b1140", { roughness: 0.8, clearcoat: 0.1 });
  COLS.forEach((c, i) => {
    print(c.name, 0.6, table, tx[i], ty(-1), 0.262, { small: true, align: "middle", ink: chalk });
    for (let r = 0; r < 3; r++) put(block(c.w, CELL - GAP, 0.08, 0.03), hole, table, tx[i], ty(r), 0.23);
  });

  // ---------- the page: a picture, a name, stars and a price for each ----------
  const GO = 0.6, DOWN = 3.3, blade = group(root), y = (r: number) => ROW * (2.5 - r) + 0.3, top = L.page.y + ROW * 3 + 0.2, low = L.page.y + 0.1;
  put(block(W + 0.8, 0.34, 0.95, 0.12), paint("red"), blade, 0, 0, 0.3);
  put(block(W + 0.4, 0.5, 0.12, 0.04), chrome, blade, 0, -0.32, 0.02);
  for (const s of [-1, 1]) put(rod(0.14, 1.5).rotateX(Math.PI / 2), chrome, blade, s * 2.2, 0.06, 1);
  put(rod(0.26, 5.4).rotateZ(Math.PI / 2), paint("ink"), blade, 0, 0.06, 1.75);
  const reach = (t: number) => mix(top, low, coast(lin(GO, GO + DOWN, t), 0.25)), inks = ["sky", "mint", "pink"] as const, slot = paint("#e9e0cb", { roughness: 0.8, clearcoat: 0.1 });
  const plates = PHONES.flatMap((p, r) => {
    const small = phone(w, from.g, p.c);
    small.g.scale.setScalar(0.58);
    small.g.position.set(-W / 2 + 1.35, y(r), 0.36);
    const words = [p.name, p.stars, rupees(p.price)], spots = [[1.35, 0.55], [-0.35 + 0.05, -0.75], [2.25, -0.75]];
    return words.map((text, k) => {
      const wide = COLS[k].w - 0.24, g = group(root), glow = { value: 0.35 }, home = vec(spots[k][0] - (k === 0 ? 0.15 : 0), y(r) + spots[k][1], 0.42).add(L.page);
      put(block(wide, 1.06, 0.2, 0.09), w.keep(lacquer(inks[k], { roughness: 0.5, clearcoat: 0.5 }, { glow })), g);
      print(text, k === 0 ? fit(text, wide - 0.5, 0.52, true) : k === 1 ? 0.52 : fit(text, wide - 0.4, 0.5), g, 0, 0, 0.112, { align: "middle", small: k !== 2 });
      put(block(wide, 1.06, 0.06, 0.02), slot, from.g, home.x - L.page.x, home.y - L.page.y, 0.27).castShadow = false;
      let at = GO;
      while (reach(at) - 0.45 > home.y && at < GO + DOWN) at += 1 / 240;
      return { g, glow, home, at: at + k * 0.09, goal: vec(tx[k], ty(r), 0.36).add(L.table), k, r };
    });
  });
  const FLY = 0.75, DONE = Math.max(...plates.map((p) => p.at)) + FLY, END = DONE + 1.4, thud = plunge(0.4), lamp = w.lamp(L.table.x, L.table.z + 3, colour("pink"), 12);
  return {
    root, END, score: [[GO, "tick"], ...plates.map((p): Hit => [p.at + FLY, "wood", 0.4]), [DONE + 0.2, "note"]], lamps: w.lamps, loose: w.loose, dispose: w.dispose,
    set(t) {
      const at = reach(t);
      blade.position.set(L.page.x, at, L.page.z + 0.5);
      blade.rotation.x = 0.1 + 0.02 * Math.sin(t * 46) * step(GO, GO + 0.2, t) * (1 - step(GO + DOWN - 0.3, GO + DOWN, t));
      let hot = 0;
      plates.forEach((p) => {
        const u = lin(p.at, p.at + FLY, t), e = u * u * (3 - 2 * u), l = t - p.at - FLY;
        p.g.position.lerpVectors(p.home, p.goal, e);
        p.g.position.y += (tall ? 0.6 : 2.4) * Math.sin(u * Math.PI);
        p.g.position.z += (tall ? 3.4 : 2.8) * Math.sin(u * Math.PI) + (l > 0 ? 0.3 * thud.at(l) : 0) * (l < 0.5 ? 1 : 0);
        p.g.rotation.set(-0.9 * Math.sin(u * Math.PI), 0, (p.k - 1) * 0.35 * Math.sin(u * Math.PI));
        const flash = l > 0 ? Math.exp(-l * 2.4) : 0, row_ = Math.exp(-(((t - DONE - 0.35 - p.r * 0.14) / 0.12) ** 2));
        p.glow.value = 0.36 + 0.9 * flash + 0.8 * row_;
        hot = Math.max(hot, flash);
      });
      lamp.value = 0.25 + 0.7 * hot;
    },
    shots: tall
      ? [see(-1, [0, 8, 0], 32, 0.2, 28, 0.12), see(GO + DOWN, [0, 7.4, 0], 33, 0.24, 28, 0.02), see(END, [0, 6.6, 0], 34.5, 0.26, 28)]
      : [see(-1, [2.6, 4.6, 0], 19, 0.2, 28, 0.14), see(GO + 1, [4.6, 4.4, 0], 19.4, 0.2, 28, 0.05), see(END, [5.4, 4, 0], 21.6, 0.22, 28)],
  };
}

const world: World = { story, closer };
export default world;
