import * as THREE from "three";
import { BALL } from "../ball";
import { clamp, G, lin, mix, ring, step } from "../maths";
import { block, chrome, dominoes, group, paint, put, rod, vec } from "../parts";
import { colour, lacquer } from "../set";
import { see } from "../shots";
import { Tape } from "../tape";
import { smallFont, widthOf } from "../type";
import { cascade, drop, getUp, lying, many, pop, print, row, workshop, type Scene, type World } from "./scene";
import { row as beats, type Hit } from "../score";

/** Every commit in Educare's public history, by day and by hour in India, read from GitHub in December 2026. */
const DAYS: { day: string; hours: Record<number, number> }[] = [
  { day: "1 March", hours: { 10: 2, 11: 5, 12: 1, 13: 2, 15: 4, 16: 4, 17: 3, 19: 2, 20: 4, 21: 1, 22: 6, 23: 6 } },
  { day: "2 March", hours: { 1: 1, 3: 5, 4: 5, 5: 2, 6: 6, 7: 7, 8: 3 } },
  { day: "3 March", hours: { 12: 2, 13: 2, 17: 1 } },
  { day: "9 March", hours: { 12: 3 } },
  { day: "12 April", hours: { 18: 1 } },
  { day: "19 April", hours: { 12: 1 } },
];
const HEAT = ["#ffd75e", "#ffba47", "#ff983c", "#ff7038", "#ea3413", "#cf1f4c", "#9b1c6d"];

/** The commits of one repository rise hour by hour into a city. A wave knocks them over, oldest first, and they get up again, newest first. */
function story(tall: boolean): Scene {
  const w = workshop(), { root } = w;
  const HOUR = tall ? 0.96 : 1.26, DAY = tall ? 2.3 : 1.9, TILE = 0.3, U = tall ? 0.76 : 0.9, HIGH = tall ? 0.8 : 0.84;
  const city = group(root);
  if (tall) city.rotation.y = Math.PI / 2;
  const x = (hour: number) => (hour - 11.5) * HOUR, z = (day: number) => (day - 2.5) * DAY - (tall ? 0.9 : 1);
  /** The same place, for things that do not turn with the city. */
  const world = (hour: number, day: number) => (tall ? vec(z(day), 0, -x(hour)) : vec(x(hour), 0, z(day)));

  // ---------- the calendar: a row for every day with work in it, a tile for every hour ----------
  const tiles = many(block(HOUR - 0.12, TILE, DAY - 0.14, 0.1).translate(0, TILE / 2, -(DAY - 0.14) / 2), Array.from({ length: 144 }, (_, i) => colour((i % 24 < 6) !== (i % 48 > 23) ? "#d9ecfb" : "#c6e2f8")), city);

  // ---------- the push arrives ----------
  const h = 1.7, th = 0.32, start = world(0, 0), last = tall ? vec(start.x, 0, start.z + 3.55) : vec(start.x, 0, start.z - 2);
  const arrive = row(tall ? [vec(last.x + 12.4, 0, last.z + 2.9), vec(last.x + 7, 0, last.z + 3.1), vec(last.x + 2, 0, last.z + 2.7), vec(last.x + 0.2, 0, last.z + 1.4), last] : [vec(last.x - 9.4, 0, last.z - 3.6), vec(last.x - 5.2, 0, last.z - 3.7), vec(last.x - 1.4, 0, last.z - 2.6), last], { h, t: th, gap: 0.92, beat: 0.095, start: 0.2, last: (t) => tip(t - tipped()) });
  const tip = drop(h, 4.6, Math.PI / 2 - (tall ? 0.05 : 0.17), 0.12), tipped = () => arrive.hits[arrive.hits.length - 1], chain = dominoes(arrive.list, arrive.size, root);

  // ---------- one block for every commit ----------
  const RISE = arrive.end + 0.25, EACH = 0.042, towers: { hour: number; day: number; n: number; from: number; at: number[]; falls: number; lean: (t: number) => number }[] = [];
  let total = 0;
  DAYS.forEach(({ hours }, day) => Object.keys(hours).map(Number).sort((a, b) => a - b).forEach((hour) => {
    const n = hours[hour];
    towers.push({ hour, day, n, from: total, at: Array.from({ length: n }, (_, i) => RISE + (total + i) * EACH), falls: 0, lean: () => 0 });
    total += n;
  }));
  const UP = RISE + total * EACH + 0.4, WAVE = UP + 1.35, BEAT = 0.098, SPAN = 0.4;
  // How many hours in, counted from the first midnight. The quiet days after the weekend follow quickly.
  const late: Record<string, number> = { "2/12": 35, "2/13": 36, "2/17": 38, "4/18": 41, "5/12": 43 };
  const order = (hour: number, day: number) => (day < 2 ? day * 24 + hour : (late[day + "/" + hour] ?? 1e9)), passes = (hour: number, day: number) => WAVE + order(hour, day) * BEAT;
  for (const q of towers) {
    const tall_ = q.n * HIGH, fall = drop(tall_, 0.9 + 1.4 / tall_, Math.PI / 2, 0.14);
    q.falls = passes(q.hour, q.day) + 0.1;
    q.lean = (t) => fall(t - q.falls);
  }
  // At noon the block of 3 March lands on the one of 9 March, and takes it along.
  const a = towers.find((q) => q.day === 2 && q.hour === 12)!, b = towers.find((q) => q.day === 3)!, touch = Math.asin((DAY - U) / (a.n * HIGH));
  let hit = a.falls;
  while (a.lean(hit) < touch) hit += 1 / 480;
  b.falls = hit;
  const second = drop(b.n * HIGH, 1.6, Math.PI / 2, 0.14), pair = cascade([{ h: a.n * HIGH, t: U, s: DAY }, { h: b.n * HIGH, t: U, s: 0 }], [a.falls, b.falls], (t) => second(t - b.falls));
  a.lean = (t) => pair(t)[0];
  b.lean = (t) => pair(t)[1];
  const blocks = many(block(U, HIGH - 0.03, U, 0.1).translate(0, HIGH / 2, 0), towers.flatMap((q) => Array.from({ length: q.n }, (_, i) => colour(HEAT[q.n - 1 - i]))), city);
  // History can be wound back: they stand up again, the newest first.
  const FLAT = passes(12, 5) + 0.75, STAND = FLAT + 0.5, BACK = 0.034, again = (hour: number, day: number) => STAND + (43 - order(hour, day)) * BACK, END = again(0, 0) + 1.2;

  // ---------- which hour, which day ----------
  const plate = w.keep(lacquer("cream", { roughness: 0.6, clearcoat: 0.3 }, { glow: { value: 0.3 } })), size = tall ? 0.66 : 0.64;
  DAYS.forEach(({ day }, i) => {
    const text = tall ? day.replace("March", "Mar").replace("April", "Apr") : day, wide = widthOf(text, size, { face: smallFont }) + 0.7, p = world(tall ? -1.35 : 0, i);
    if (!tall) p.x -= HOUR / 2 + 0.3 + wide / 2;
    put(block(tall ? DAY - 0.2 : wide, 0.16, tall ? 1.05 : 1.2, 0.07), plate, root, p.x, 0.08, p.z);
    lying(text, tall ? Math.min(0.52, (DAY - 0.45) / widthOf("19 Apr", 1, { face: smallFont })) : size, root, p.x, 0.165, p.z, { small: true, align: "middle" });
  });
  for (const [hour, text] of [[0, "midnight"], [6, "6 am"], [12, "noon"], [18, "6 pm"]] as const) {
    if (tall && !hour) continue;
    const p = world(hour, 5), wide = widthOf(text, size, { face: smallFont }) + 0.7;
    const px = tall ? p.x + DAY / 2 + 0.2 + wide / 2 : p.x - HOUR / 2 + wide / 2, pz = tall ? p.z : p.z + DAY / 2 + 0.75;
    put(block(wide, 0.16, 1.05, 0.07), plate, root, px, 0.08, pz);
    lying(text, size, root, px, 0.165, pz, { small: true, align: "middle" });
  }

  // ---------- the count ----------
  const NUM = 2, wide = widthOf("0", NUM) * 1.02, WORD = 0.92, SW = wide * 2 + widthOf("commits", WORD) + 2.1, SH = 3.2, SY = tall ? 5.4 : 7.9;
  const sign = group(root, tall ? 0.2 : -0.6, 0, tall ? -14.6 : -8.6), shine = { value: 0 };
  put(block(SW, SH, 0.5, 0.2), w.keep(lacquer("ink", { roughness: 0.45, clearcoat: 0.6 })), sign, 0, SY, 0);
  for (const s of [-1, 1]) put(rod(0.17, SY), chrome, sign, s * SW * 0.36, SY / 2, -0.1);
  const bright = w.keep(lacquer("butter", { roughness: 0.6, clearcoat: 0.2 }, { glow: shine }));
  const digits = [0, 1].map((k) => Array.from({ length: 10 }, (_, d) => print(`${d}`, NUM, sign, -SW / 2 + 0.9 + wide * (k + 0.5), SY, 0.262, { ink: bright, align: "middle" })));
  print("commits", WORD, sign, -SW / 2 + 1.2 + wide * 2, SY - 0.62, 0.262, { ink: "cream" });
  print("Educare", 0.72, sign, -SW / 2 + 1.24 + wide * 2, SY + 0.68, 0.262, { ink: "cream", small: true });

  // ---------- the second push ----------
  const tape = new Tape(WAVE - 0.85, BALL), land = world(0, 0), side = tall ? vec(-0.95, 0, 0.3) : vec(-0.35, 0, -0.94), floor = TILE + BALL, p = vec(0, 0, 0);
  const v0 = 3, high = v0 * -0.85 + 0.5 * G * 0.85 * 0.85;
  for (let u = 0; u < 0.85; u += Tape.dt) tape.add(p.copy(land).setY(floor + high + v0 * u - 0.5 * G * u * u).addScaledVector(side, -1.6 * (1 - u / 0.85)));
  const over = 1.2;
  for (let u = 0, d = 0, y = floor, v = 5.2, go = 2.6; u < 2.6; u += Tape.dt) {
    d += go * Tape.dt;
    v -= G * Tape.dt;
    y += v * Tape.dt;
    const ground = d > over ? BALL : floor;
    if (y < ground) {
      y = ground;
      v = v < -1.4 ? -v * 0.36 : 0;
    }
    if (d > over && !v) go *= Math.exp(-2.2 * Tape.dt);
    tape.add(p.copy(land).setY(y).addScaledVector(side, d));
  }

  const nudge = w.sway(sign.position.x, SY, sign.position.z, 0.3), M = new THREE.Matrix4(), R = new THREE.Matrix4();
  const hot = w.lamp(tall ? -3 : 6, tall ? -4 : -3, colour("orange"), 15), warm = w.lamp(tall ? 0 : -8, tall ? 6 : -1, colour("butter"), 13);
  return {
    root, END, score: [...beats(total, RISE, EACH, "wood", 0.1), ...towers.map((q): Hit => [q.falls, "wood", 0.5]), ...beats(43, STAND, BACK, "wood", 0.1)], tape, lamps: w.lamps, loose: w.loose, dispose: w.dispose,
    set(t) {
      chain.set(t);
      // The wave: every tile tips up from behind as it passes.
      for (let i = 0; i < 144; i++) {
        const hour = i % 24, day = Math.floor(i / 24), u = t - passes(hour, day), r = t - again(hour, day), bump = (u: number) => (u > 0 && u < SPAN ? 0.34 * Math.sin((u / SPAN) * Math.PI) ** 1.3 : 0), up = bump(u) + bump(r) * 0.7;
        M.makeRotationX(up).setPosition(x(hour), 0, z(day) + (DAY - 0.14) / 2);
        tiles.set(i, M, up * 1.6);
      }
      tiles.done();
      let heat = 0;
      for (const q of towers) {
        const r = t - again(q.hour, q.day), rise = getUp(r, 0.44), lean = r > 0 ? (rise < 0 ? (-rise * Math.PI) / 2 : -rise * 0.8) : q.lean(t), e = q.at.map((s) => pop((t - s) / 0.42, 1.1)), risen = q.at.map((s) => t > s), u = t - q.falls;
        let above = 0;
        for (let i = q.n - 1; i >= 0; i--) {
          const k = risen[i] ? e[i] : 0, y = TILE + above - (1 - k) * HIGH;
          above += k * HIGH;
          M.makeTranslation(x(q.hour), TILE, z(q.day) + U / 2).multiply(R.makeRotationX(lean)).multiply(R.makeTranslation(0, y - TILE, -U / 2));
          const glow = risen[i] ? 0.42 + 0.9 * Math.exp(-(t - q.at[i]) * 2.4) + (u > 0 ? 0.7 * Math.exp(-u * 2) : 0) + (r > 0 ? 0.8 * Math.exp(-r * 2) : 0) : 0;
          blocks.set(q.from + i, M, glow);
          heat += glow;
        }
      }
      blocks.done();
      const n = clamp(Math.ceil((t - RISE) / EACH), 0, total);
      digits.forEach((set, k) => set.forEach((m, d) => (m.visible = d === (k ? n % 10 : Math.floor(n / 10)) && (k > 0 || n > 9))));
      shine.value = 0.7 + 0.5 * Math.exp(-Math.max(0, t - UP) * 2) * step(RISE, RISE + 0.2, t);
      sign.rotation.set(nudge.z * 0.4, 0, -nudge.x * 0.4 + 0.012 * ring(t - UP, 5, 24));
      hot.value = (heat / total) * 0.9;
      warm.value = (heat / total) * 0.7;
    },
    shots: tall
      ? [see(-1, [0, 0, 5], 34, 0.95, 28, -0.2), see(RISE, [-0.6, 0.4, 5], 31, 0.62, 28, -0.12), see(UP, [0.6, -1.6, 0], 35.5, 0.62, 28, -0.1), see(WAVE + 0.6, [0.6, -2, 0.6], 36, 0.68, 28, -0.04), see(FLAT, [0.7, -2.8, 0.6], 37, 0.78, 28), see(END, [0.6, -2, 0], 37, 0.64, 28, -0.16)]
      : [see(-1, [-10, -2, 0], 22, 0.9, 28, -0.3), see(RISE, [-10.8, -1.4, -1], 19, 0.42, 29, -0.2), see(RISE + 1.2, [-0.9, 0.6, -2], 23.8, 0.37, 28, 0.08), see(UP, [-1.3, 0.8, -1], 23.6, 0.4, 28, 0.05), see(WAVE, [-1.8, 0.7, -1], 23, 0.43, 28, 0.02), see(WAVE + 2.2, [-1.2, 0.5, -1], 23.6, 0.48, 28, -0.03), see(FLAT, [-1.4, 0.1, -1], 25, 0.54, 28, -0.02), see(END, [-1.6, 0.6, -1], 23.4, 0.42, 28, 0.05)],
  };
}

/** Seven names it looks for, one falling on the next, and the page they are turned into. */
function closer(tall: boolean): Scene {
  const w = workshop(), { root } = w;
  const NAMES = ["package.json", "requirements.txt", "Cargo.toml", "go.mod", "pom.xml", "composer.json", "Gemfile"], PAINTS = ["butter", "pink", "orange", "cream", "lilac", "red", "mint"] as const;
  const L = tall ? { x: -7.6, z: 3.4, h: 5, t: 0.9, d: 2.6, s: 1.42, print: [1.9, -5.2] } : { x: -5.4, z: 0.6, h: 5.6, t: 0.98, d: 3, s: 1.66, print: [15.6, -1.6] };
  const N = NAMES.length, START = 0.75, hits = NAMES.map((_, i) => START + i * 0.21), LAST = L.x + (N - 1) * L.s + L.t / 2;
  const BUTTON = 0.62, flat = Math.PI / 2 - Math.asin(BUTTON / (L.h - 0.7)), lastFall = drop(L.h, 1.9, flat, 0.12);
  const lean = cascade(NAMES.map(() => ({ h: L.h, t: L.t, s: L.s })), hits, (t) => lastFall(t - hits[N - 1]));
  let PRESS = hits[N - 1];
  while (lastFall(PRESS - hits[N - 1]) < flat - 1e-3) PRESS += 1 / 240;

  const size = Math.min(0.62, (L.h - 0.8) / widthOf("requirements.txt", 1, { face: smallFont }));
  const files = NAMES.map((name, i) => {
    const glow = { value: 0 }, m = group(root, L.x + i * L.s + L.t / 2, 0, L.z);
    put(block(L.t, L.h, L.d, 0.14), w.keep(lacquer(PAINTS[i], { roughness: 0.45, clearcoat: 0.6 }, { glow })), m, -L.t / 2, L.h / 2, 0);
    // Written up the spine, so that it is the right way up once the file has fallen.
    const word = print(name, size, m, -L.t / 2, 0.42, L.d / 2 + 0.012, { small: true, ink: PAINTS[i] === "red" ? "cream" : "ink" });
    word.rotation.z = Math.PI / 2;
    return { m, glow, sway: w.sway(L.x + i * L.s, L.h * 0.7, L.z, 0.35) };
  });

  // ---------- the button, and the machine that writes ----------
  const [px, pz] = L.print, bx = LAST + L.h - 1.2, button = group(root, bx, 0, L.z);
  put(block(2.4, 0.3, 2.4, 0.12), paint("ink"), button, 0, 0.15, 0);
  const cap = put(rod(0.8, 0.5), paint("red"), button, 0, 0.36, 0);
  const PW = tall ? 8 : 7, PH = tall ? 11.4 : 10.4, box = group(root, px, 0, pz);
  put(block(PW + 1.8, 1.9, 2.8, 0.3), paint("ink"), box, 0, 0.95, 0);
  put(block(PW + 0.5, 0.08, 0.6, 0.03), paint("#0b1140"), box, 0, 1.9, 0);
  const lights = [0, 1, 2].map((i) => {
    const glow = { value: 0 };
    put(new THREE.SphereGeometry(0.2, 20, 14), w.keep(lacquer("butter", {}, { glow })), box, PW / 2 - 0.2 - i * 0.62, 0.95, 1.42);
    return glow;
  });
  const wire = new THREE.CatmullRomCurve3(tall ? [vec(bx, 0.1, L.z - 1.2), vec(bx + 0.4, 0.1, L.z - 3), vec(px + 2, 0.1, pz + 3), vec(px + 1.4, 0.3, pz + 1.3)] : [vec(bx + 1.2, 0.1, L.z), vec(bx + 2.2, 0.1, L.z + 0.6), vec(px - PW / 2 - 1.6, 0.1, pz + 0.8), vec(px - PW / 2 - 0.8, 0.3, pz)]);
  put(new THREE.TubeGeometry(wire, 60, 0.09, 8), paint("red"), root);

  // ---------- README.md, one section after another ----------
  const shine = { value: 0 }, page = group(root, px, 0, pz), line = paint("#a9c4e4", { roughness: 0.8, clearcoat: 0 });
  put(block(PW, PH, 0.2, 0.09), w.keep(lacquer("cream", { roughness: 0.6, clearcoat: 0.25 }, { glow: shine })), page, 0, PH / 2, 0);
  print("README.md", (PW - 1.4) / widthOf("README.md", 1), page, -PW / 2 + 0.7, PH - 1.15, 0.112);
  const parts = ["Features", "Installation", "Usage", "Contributing", "License"], gap = (PH - 2.6) / parts.length;
  parts.forEach((text, i) => {
    const y = PH - 2.55 - i * gap;
    print(text, 0.6, page, -PW / 2 + 0.7, y, 0.112, { small: true, ink: "red" });
    for (let k = 0; k < 2; k++) {
      const long = (PW - 1.4) * [[1, 0.74], [0.9, 0.5], [0.96, 0.62], [0.84, 0.4], [0.7, 0.3]][i][k];
      put(new THREE.BoxGeometry(long, 0.15, 0.02), line, page, -PW / 2 + 0.7 + long / 2, y - 0.62 - k * 0.36, 0.105).castShadow = false;
    }
  });
  const WRITE = PRESS + 0.35, STEP = 0.36, STEPS = parts.length + 1, DONE = WRITE + STEPS * STEP, END = DONE + 1.1, hang = w.sway(px, PH * 0.7, pz, 0.35);
  const lamp = w.lamp(px, pz + 4, colour("cream"), 13), row_ = w.lamp(L.x + 5, L.z + 1, colour("orange"), 13);
  return {
    root, END, score: [...hits.map((t): Hit => [t, "wood"]), [PRESS, "thud", 0.5], ...beats(STEPS, WRITE, STEP, "note"), [DONE, "bell", 0.5]], lamps: w.lamps, loose: w.loose, dispose: w.dispose,
    set(t) {
      const leans = lean(t);
      let lit = 0;
      files.forEach((q, i) => {
        q.m.rotation.z = -leans[i] - (leans[i] ? 0 : q.sway.x * 0.5);
        q.glow.value = 0.34 + 0.75 * clamp(leans[i] * 3) * (0.5 + 0.8 * Math.exp(-Math.max(0, t - hits[i]) * 1.4));
        lit += q.glow.value / N;
      });
      cap.position.y = 0.36 + 0.2 * (1 - step(PRESS - 0.05, PRESS, t));
      lights.forEach((g, i) => (g.value = t > PRESS ? (t < DONE ? 0.5 + 1.4 * Math.max(0, Math.sin((t - PRESS) * 13 - i * 1.6)) : 0.9) : 0.08));
      let up = 0;
      for (let i = 0; i < STEPS; i++) up += pop((t - WRITE - i * STEP) / (STEP * 0.8), 0.7) * (t > WRITE + i * STEP ? 1 : 0);
      const settle = ring(t - DONE, 5, 17);
      page.position.y = mix(-PH - 0.4, 1.5, up / STEPS);
      page.rotation.set(0.02 * settle + hang.z * 0.25, 0, -hang.x * 0.25);
      page.visible = t > WRITE - 0.1;
      box.scale.y = 1 + 0.02 * Math.sin((t - WRITE) * 40) * step(WRITE, WRITE + 0.1, t) * (1 - step(DONE - 0.1, DONE, t));
      shine.value = 0.45 + 0.35 * step(WRITE, DONE, t);
      lamp.value = lin(WRITE, DONE, t) * 0.9;
      row_.value = lit * 0.6;
    },
    shots: tall
      ? [see(-1, [-2, 2.4, 2], 30, 0.34, 28, 0.14), see(PRESS, [0, 2.6, 0], 34, 0.36, 28, 0.04), see(END, [0, 2.6, 0], 37, 0.38, 28)]
      : [see(-1, [-1.4, 1.8, 0], 17.6, 0.3, 28, 0.16), see(PRESS, [2.6, 2.2, 0], 20, 0.28, 28, 0.06), see(END, [4, 2.5, 0], 23.4, 0.28, 28)],
  };
}

const world: World = { story, closer };
export default world;
