import * as THREE from "three";
import { clamp, G, lin, mix, ring, step } from "../maths";
import { block, chrome, dominoes, group, outline, paint, put, rod, solid, vec } from "../parts";
import { colour, lacquer, type Colour } from "../set";
import { see } from "../shots";
import { chalk, drop, fit, heart, person, pop, print, row, workshop, type Scene, type Shop, type World } from "./scene";
import { row as beats, type Hit } from "../score";

const COMMITTEES = [
  { name: "Sports", c: "orange", follow: false }, { name: "Coding", c: "butter", follow: true }, { name: "Drama", c: "pink", follow: true },
  { name: "Robotics", c: "lilac", follow: false }, { name: "Music", c: "mint", follow: true },
] as const;
const CARD = { w: 4.5, h: 1.86, t: 0.24 };
const plate = (W: number, H: number, r: number) => outline([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]], r);

/** A post: who it is from, and two lines. */
function post(w: Shop, parent: THREE.Object3D, name: string, c: Colour, W = CARD.w, H = CARD.h) {
  const g = group(parent), glow = { value: 0.3 }, face = CARD.t / 2 + 0.012, ink = paint("ink", { roughness: 0.85, clearcoat: 0 });
  put(block(W, H, CARD.t, 0.11), w.keep(lacquer(c, { roughness: 0.4, clearcoat: 0.6 }, { glow })), g);
  put(rod(0.3, 0.05).rotateX(Math.PI / 2), ink, g, -W / 2 + 0.58, H / 2 - 0.55, face);
  print(name, fit(name, W - 1.5, 0.56, true), g, -W / 2 + 1.06, H / 2 - 0.55, face, { small: true });
  for (const [l, y] of [[W - 0.7, -0.24], [W - 1.7, -0.58]]) put(new THREE.BoxGeometry(l, 0.15, 0.03), ink, g, -W / 2 + 0.32 + l / 2, y, face).castShadow = false;
  return { g, glow };
}

/** Five committees throw out their news. What you follow lands in your phone, newest on top. The rest lands on the floor. */
function story(tall: boolean): Scene {
  const w = workshop(), { root } = w, S = tall ? 0.76 : 1, PS = tall ? 0.94 : 0.9;
  const L = tall ? { stack: vec(-3.7, 0, 1.4), phone: vec(3.9, 0, -4.4) } : { stack: vec(1.6, 0, -2.4), phone: vec(14.4, 0, -2.6) };

  // ---------- the committees ----------
  const W = 8.8, HIGH = 1.7, DEEP = 3.4, BASE = 0.5, level = (i: number) => BASE + HIGH * (4 - i + 0.5);
  const stack = group(root, L.stack.x, 0, L.stack.z);
  stack.scale.setScalar(S);
  put(block(W + 0.5, BASE, DEEP + 0.5, 0.18), paint("ink"), stack, 0, BASE / 2, 0);
  const slabs = COMMITTEES.map((q, i) => {
    const g = group(stack, 0, level(i), 0), glow = { value: 0.25 }, face = DEEP / 2 + 0.012;
    put(block(W, HIGH - 0.08, DEEP, 0.18), w.keep(lacquer(q.c, { roughness: 0.42, clearcoat: 0.6 }, { glow })), g);
    print(q.name, 0.76, g, -W / 2 + 0.5, 0, face, { small: true });
    const word = q.follow ? "Following" : "Follow", pill = group(g, W / 2 - 1.86, 0, DEEP / 2);
    put(solid(plate(2.9, 0.98, 0.44), -0.05, 0.07, 0.04), q.follow ? paint("ink") : paint("cream", { roughness: 0.6 }), pill);
    print(word, fit(word, 2.2, 0.5, true), pill, 0, 0, 0.082, { small: true, align: "middle", ink: q.follow ? chalk : "ink" });
    // The slot the news comes out of.
    put(block(0.08, 0.62, CARD.h + 0.5, 0.03), paint("#0b1140", { roughness: 0.9, clearcoat: 0 }), g, W / 2, 0, 0);
    return { ...q, g, glow, sway: w.sway(L.stack.x, level(i) * S, L.stack.z + 1, 0.3) };
  });

  // ---------- the phone ----------
  const PW = 5.7, PH = 12, SLOTS = 4, PITCH = CARD.h + 0.2, shine = { value: 0.3 }, device = group(root, L.phone.x, 0, L.phone.z), turn = tall ? -0.1 : -0.2;
  device.scale.setScalar(PS);
  const lid = group(device, 0, PH / 2 + 0.42, 0), screen = { value: 0.22 };
  put(solid(plate(PW, PH, 0.95), -0.4, 0.3, 0.16), w.keep(lacquer("cream", { roughness: 0.35, clearcoat: 0.9 }, { glow: shine })), lid);
  put(solid(plate(PW - 0.55, PH - 0.55, 0.72), 0.2, 0.34, 0.03), w.keep(lacquer("ink", { color: "#141d63", roughness: 0.35, clearcoat: 0.6 }, { glow: screen })), lid);
  put(solid(plate(1.5, 0.3, 0.14), 0.3, 0.38, 0.03), paint("#0b1140"), lid, 0, PH / 2 - 0.66, 0);
  print("Feed", 0.78, lid, -CARD.w / 2 + 0.05, PH / 2 - 1.55, 0.352, { ink: "cream" });
  put(block(PW + 1.2, 0.5, 2.6, 0.2), paint("ink"), device, 0, 0.25, 0);
  const slotY = (i: number) => PH / 2 - 2.4 - CARD.h / 2 - i * PITCH, hollow = paint("#0d1550", { roughness: 0.9, clearcoat: 0 });
  for (let i = 0; i < SLOTS; i++) put(solid(plate(CARD.w, CARD.h, 0.2), 0.3, 0.37, 0.02), hollow, lid, 0, slotY(i), 0).castShadow = false;

  // ---------- the push ----------
  const h = 2.2, th = 0.42, lx = L.stack.x - (W / 2 + 0.25) * S - 1.5, z = L.stack.z;
  const arrive = row(tall ? [vec(lx - 1.6, 0, z - 13), vec(lx - 1.4, 0, z - 8), vec(lx - 0.9, 0, z - 3), vec(lx, 0, z)] : [vec(lx - 10.8, 0, z - 6.6), vec(lx - 6.8, 0, z - 4.6), vec(lx - 2.8, 0, z - 1.3), vec(lx, 0, z)], { h, t: th, gap: 1.16, beat: 0.1, start: 0.25, last: (t) => lean(t - hit()) });
  const lean = drop(h, 5, Math.asin(clamp((1.5 - th / 2) / h, 0, 1)), 0.1), hit = () => arrive.hits[arrive.hits.length - 1], chain = dominoes(arrive.list, arrive.size, root), HIT = hit() + 0.16;

  // ---------- the news ----------
  const EXIT = 0.3, FLY = 0.86, GAP = 0.8, FIRST = HIT + 0.3, peep = W / 2 - 0.12 * CARD.w, away = W / 2 + CARD.w / 2 + 0.1;
  const floor = tall ? [vec(2.4, 0.13, 4.8), vec(5.2, 0.13, 2.8)] : [vec(9.1, 0.13, 2.8), vec(10.2, 0.13, -0.6)];
  let missed = 0;
  const news = [1, 0, 2, 3, 4, 1].map((from, i) => {
    const q = COMMITTEES[from], made = post(w, root, q.name, q.c), at = FIRST + i * GAP, again = i === 5;
    return { ...made, from, i, at, follow: q.follow, again, rest: q.follow ? undefined : floor[missed], yaw: q.follow ? 0 : [0.35, -0.3][missed++], lands: at + EXIT + FLY };
  });
  const kept = news.filter((n) => n.follow), LAST = kept[kept.length - 1].lands;
  /** How far down the feed a post has been pushed by the ones after it. */
  const depth = (k: number, t: number) => kept.slice(k + 1).reduce((s, n) => s + step(n.lands - 0.3, n.lands - 0.03, t), 0);

  // ---------- a like, and the news of it going back ----------
  const LIKE = LAST + 0.45, BACK = LIKE + 0.75, HOME = BACK + 0.8, red = { value: 0.8 }, love = put(heart(1.3), w.keep(lacquer("red", { roughness: 0.3, clearcoat: 0.9 }, { glow: red })), root);
  const END = HOME + 1.5, glow = w.lamp(L.phone.x, L.phone.z + 3.5, colour("sky"), 14), near = w.lamp(L.stack.x + 2, L.stack.z + 4, colour("butter"), 11), nudge = w.sway(L.phone.x, 7, L.phone.z, 0.3);
  const p = vec(0, 0, 0), a = vec(0, 0, 0), b = vec(0, 0, 0), n = vec(0, 0, 0), Q = new THREE.Quaternion(), E = new THREE.Euler();
  /** From one place to another, leaving at one speed and arriving at another. */
  const ease = (k: number, v0: number, v1: number) => k * (1 - k) * (1 - k) * v0 + k * k * (3 - 2 * k) + k * k * (k - 1) * v1;
  return {
    root, END, score: [[HIT, "wood", 0.7], ...news.map((n): Hit => [n.lands, "wood", 0.5]), [LIKE, "glass"], [HOME, "note"]], lamps: w.lamps, loose: w.loose, dispose: w.dispose,
    set(t) {
      chain.set(t);
      const tremble = ring(t - HIT, 3.6, 22);
      slabs.forEach((s, i) => {
        // Every slab jumps back as its news shoots out.
        const kick = news.reduce((sum, q) => (q.from === i ? sum + ring(t - q.at - 0.06, 7, 17) : sum), 0), told = i === 1 && t > HOME ? Math.exp(-(t - HOME) * 1.6) : 0;
        s.g.position.x = 0.05 * (4 - i) * tremble * 0.6 - 0.42 * kick + 0.12 * ring(t - HIT - 0.03 * (4 - i), 6, 26);
        s.g.rotation.set(s.sway.z * 0.12, s.sway.x * 0.2, 0);
        s.glow.value = 0.22 + 0.5 * Math.max(0, kick) + 0.9 * told;
      });
      lid.rotation.set(-0.07 + nudge.z * 0.25, turn + nudge.x * 0.4, 0);
      const pat = kept.reduce((s, q) => s + ring(t - q.lands, 9, 30), 0);
      lid.position.z = -0.12 * pat;
      root.updateMatrixWorld();
      lid.getWorldQuaternion(Q);
      n.set(0, 0, 1).applyQuaternion(Q);
      let hot = 0;
      news.forEach((q) => {
        const { g } = q, u = t - q.at, out = u - EXIT, k = clamp(out / FLY), slab = slabs[q.from].g.position, y = level(q.from) * S;
        // The second one from the same committee only looks out once the first has gone.
        const ready = q.again ? step(news[0].at + 0.5, news[0].at + 0.9, t) : 1;
        g.visible = ready > 0;
        a.set(L.stack.x + (mix(W / 2 - CARD.w / 2 - 0.3, peep, ready) + slab.x) * S, y, L.stack.z);
        b.set(L.stack.x + away * S, y, L.stack.z);
        const size = mix(S, PS, q.follow ? step(0, 1, k) : 0);
        if (out <= 0) {
          p.copy(a);
          const e = clamp(u / EXIT);
          p.x = mix(a.x, b.x, e * e);
          g.position.copy(p);
          g.rotation.set(-Math.PI / 2, 0, 0);
          g.scale.setScalar(size);
          q.glow.value = 0.25 + 0.3 * step(-0.35, 0, u);
          return;
        }
        const at = b.clone(), dash = ((2 * (b.x - a.x)) / EXIT) * FLY;
        if (q.follow) {
          const place = kept.indexOf(q), goal = lid.localToWorld(vec(0, slotY(k < 1 ? 0 : depth(place, t)), 0.5)), gone = t - q.lands;
          if (k < 1) {
            const rise = (goal.y - at.y) / FLY + (G * FLY) / 2, along = goal.x - at.x;
            p.set(at.x + along * ease(k, Math.min(3, dash / along), 0.35), at.y + rise * out - (G * out * out) / 2, mix(at.z, goal.z, k)).addScaledVector(n, 2.6 * Math.sin(k * Math.PI) * (1 - 0.3 * k));
            E.set(mix(-Math.PI / 2, -Math.PI * 2, step(0, 0.96, k)) + lid.rotation.x * k, lid.rotation.y * k, 0.5 * Math.sin(k * Math.PI), "YXZ");
            g.rotation.copy(E);
          } else {
            p.copy(goal).addScaledVector(n, 0.22 * Math.max(0, ring(gone, 9, 24)));
            g.quaternion.copy(Q);
          }
          const flash = gone > 0 ? Math.exp(-gone * 2.2) : 0;
          hot = Math.max(hot, flash);
          q.glow.value = 0.42 + 0.6 * flash + (place === kept.length - 1 && t > LIKE ? 0.35 * Math.exp(-(t - LIKE) * 2) : 0);
        } else {
          // Nobody here follows this one, so it comes down short of the phone and slides to a stop.
          const goal = q.rest!, slide = 1.5, up = 11.5, T = (up + Math.sqrt(up * up + 2 * G * (at.y - goal.y))) / G, e = clamp(out / T), late = out - T, dx = goal.x - at.x, dz = goal.z - at.z, far = Math.hypot(dx, dz);
          const left = late > 0 ? slide * Math.exp(-late * 5) : slide;
          p.set(goal.x - (dx / far) * left, late > 0 ? goal.y + 0.35 * Math.max(0, ring(late, 9, 14)) : at.y + up * out - (G * out * out) / 2, goal.z - (dz / far) * left);
          if (late < 0) {
            p.x = mix(at.x, p.x, ease(e, 1.4, 0.9));
            p.z = mix(at.z, p.z, e);
          }
          const spin = step(0, 1, e);
          E.set(-Math.PI / 2 - Math.PI * 2 * spin, q.yaw * (late > 0 ? 1 + 0.2 * (1 - Math.exp(-late * 5)) : spin), 0.6 * Math.sin(e * Math.PI), "YXZ");
          g.rotation.copy(E);
          q.glow.value = mix(0.4, 0.06, step(0, 0.8, late));
        }
        g.position.copy(p);
        g.scale.setScalar(size);
      });
      // The heart pops up on the newest post, then goes to tell whoever wrote it.
      const from = lid.localToWorld(vec(CARD.w / 2 - 0.7, slotY(0) - 0.35, 1.05)), to = vec(L.stack.x + 0.42 * S, level(1) * S, L.stack.z + (DEEP / 2 + 0.28) * S), k = clamp((t - BACK) / (HOME - BACK)), e = k * k * (3 - 2 * k);
      love.visible = t > LIKE;
      love.position.lerpVectors(from, to, e);
      love.position.y += 3.4 * Math.sin(e * Math.PI) * (1 - 0.25 * e);
      love.position.z += 3 * Math.sin(e * Math.PI);
      love.scale.setScalar(Math.max(0.001, pop((t - LIKE) / 0.36, 2.4)) * mix(PS, 0.66 * S, e) * (1 + 0.35 * Math.max(0, ring(t - HOME, 5, 16))));
      love.rotation.set(0, Math.PI * 2 * e + 0.4 * ring(t - LIKE - 0.1, 3, 11) + lid.rotation.y * (1 - e), 0);
      red.value = 0.75 + 0.5 * Math.max(0, ring(t - HOME, 4, 12));
      screen.value = 0.3 + 0.5 * hot;
      shine.value = 0.24 + 0.12 * hot;
      glow.value = 0.45 + 0.8 * hot;
      near.value = 0.3 + (t > HOME ? 0.7 * Math.exp(-(t - HOME) * 1.6) : 0);
    },
    shots: tall
      ? [see(-1, [-7, 0, 0], 31, 0.8, 28, -0.2), see(HIT, [-2.4, 3.6, 0], 27, 0.26, 28, -0.12), see(news[2].at, [-0.3, 4.2, 0], 30, 0.28, 28, -0.04), see(LAST, [-0.3, 3.8, 0], 31, 0.32, 28, 0.03), see(END, [-0.4, 3.5, 0], 32, 0.34, 28)]
      : [see(-1, [-13, 0, 0], 20, 0.8, 28, -0.3), see(HIT, [1, 3.6, 0], 18.4, 0.24, 28, -0.16), see(news[2].at, [6, 4.2, 0], 20, 0.24, 28, -0.05), see(LAST, [7.4, 4, 0], 20.6, 0.26, 28, 0.03), see(END, [6, 3.7, 0], 21.6, 0.28, 28)],
  };
}

/** Two people want to post. The gate stays shut for a student, and opens for a committee. */
function closer(tall: boolean): Scene {
  const w = workshop(), { root } = w, S = tall ? 0.79 : 1, LANE = tall ? 2.9 : 3.1, ARM = 5.4, HAND = 1.72;
  const all = group(root, tall ? 0 : 9.6, 0, tall ? -1.6 : -1.4);
  all.scale.setScalar(S);

  // ---------- the board ----------
  const BW = 14.4, BH = 4.4, UP = 4.5, BACK_ = -4.6, board = group(all, 0, UP + BH / 2, BACK_), CW = 4.2, CH = 2.2, px = (i: number) => (i - 1) * (CW + 0.35);
  put(block(BW, BH, 0.6, 0.26), paint("ink"), board);
  for (const s of [-1, 1]) put(rod(0.2, UP + 0.4), chrome, all, s * BW * 0.4, (UP + 0.4) / 2, BACK_ - 0.1);
  print("Posts", 0.72, board, px(0) - CW / 2 + 0.05, BH / 2 - 0.78, 0.312, { ink: "cream" });
  const hollow = paint("#0b1140", { roughness: 0.9, clearcoat: 0 }), py = -0.62;
  for (let i = 0; i < 3; i++) put(block(CW, CH, 0.08, 0.03), hollow, board, px(i), py, 0.3).castShadow = false;
  const old = (["pink", "mint"] as const).map((c, i) => ({ ...post(w, board, ["Drama", "Music"][i], c, CW, CH), i }));

  // ---------- the gate ----------
  const pole = group(all);
  put(block(1.1, 0.4, 1.1, 0.14), paint("ink"), pole, 0, 0.2, 0);
  put(rod(0.3, 2.7), chrome, pole, 0, 1.5, 0);
  put(new THREE.SphereGeometry(0.42, 28, 18), paint("red"), pole, 0, 2.95, 0);
  const arms = [-1, 1].map((s) => {
    const g = group(all, s * 0.1, HAND, 0.42), glow = { value: 0.3 };
    for (let i = 0; i < 6; i++) put(block(ARM / 6 - 0.02, 0.44, 0.24, 0.07), i % 2 ? w.keep(lacquer("cream", { roughness: 0.5 }, { glow })) : w.keep(lacquer("red", { roughness: 0.45 }, { glow })), g, s * (0.3 + (ARM / 6) * (i + 0.5)), 0, 0);
    put(rod(0.34, 0.3).rotateX(Math.PI / 2), paint("ink"), g, 0, 0, 0.05);
    return { g, glow };
  });

  // ---------- two people, each with a card ----------
  const who = [{ s: -1, name: "Committee", c: "butter" }, { s: 1, name: "Student", c: "cobalt" }] as const;
  const folk = who.map(({ s, name, c }) => {
    const x = s * (LANE + (tall ? 4 : 4.3)), g = group(all, x, 0, 3.3), one = person(w, g, c, 1.05);
    one.g.position.y = 1.02;
    put(block(4.1, 1, 2.2, 0.18), paint("ink"), g, 0, 0.5, 0);
    print(name, fit(name, 3.5, 0.62, true), g, 0, 0.5, 1.112, { small: true, align: "middle", ink: chalk });
    const card = post(w, all, name === "Student" ? "Student" : "Coding", name === "Student" ? "sky" : "butter", CW, CH);
    return { ...one, card, s, sway: w.sway((x + all.position.x) * S, 2, 3, 0.8) };
  });
  // The answer a student gets.
  const NO = group(all, LANE + 0.2, HAND + 0.2, 0.75), no = { value: 0.5 };
  put(solid(plate(3.5, 1.7, 0.4), -0.16, 0.16, 0.07), w.keep(lacquer("red", { roughness: 0.4, clearcoat: 0.6 }, { glow: no })), NO);
  print("403", fit("403", 2.7, 1.1), NO, 0, 0, 0.172, { ink: "cream", align: "middle" });

  const START = 3.6, STAY = CH / 2 + 0.06, GO = 0.5, BUMP = GO + 0.72, NEXT = BUMP + 1.35, WAIT = NEXT + 0.6, OPEN = WAIT + 0.12, THROUGH = OPEN + 0.42, JUMP = THROUGH + 0.62, FLY = 0.78, LANDS = JUMP + FLY, END = LANDS + 1.7, shut = drop(ARM, 0.4, 1.2, 0.22), CLOSE = JUMP + 0.12;
  const lamp = w.lamp(all.position.x, all.position.z + 1, colour("butter"), 13), warn = w.lamp(all.position.x + LANE * S, all.position.z + 3, colour("red"), 8), at = vec(0, 0, 0);
  return {
    root, END, score: [[BUMP, "thud", 0.5], [OPEN, "steel", 0.4], [LANDS, "thud", 0.6], ...beats(3, LANDS + 0.1, 0.09, "note")], lamps: w.lamps, loose: w.loose, dispose: w.dispose,
    set(t) {
      const [yes, not] = folk, hop = (u: number) => 0.55 * Math.sin(clamp(u / 0.34) * Math.PI);
      folk.forEach((f, i) => {
        const go = i ? GO : NEXT;
        f.g.position.y = 1.02 + hop(t - go + 0.12) + (i ? 0 : hop(t - LANDS - 0.1) + hop(t - LANDS - 0.5));
        f.g.rotation.set(f.sway.z, 0, -f.sway.x - f.s * 0.12 * Math.sin(clamp((t - go + 0.1) / 0.5) * Math.PI) + (i ? 0.1 * ring(t - BUMP - 0.1, 2.4, 9) : 0));
      });
      // The student's card runs into the arm and comes back.
      const slide = (from: number, to: number, k: number) => mix(from, to, k * k * (1.6 - 0.6 * k)), hit = t - BUMP, stop = 0.78;
      const zn = hit < 0 ? slide(START, stop, lin(GO, BUMP, t)) : stop + 1.75 * (1 - Math.exp(-hit * 4.2));
      not.card.g.position.set(LANE, STAY, zn);
      not.card.g.rotation.set(hit > 0 ? 0.16 * ring(hit, 4, 13) : -0.08 * step(GO, GO + 0.2, t), 0, 0);
      not.card.glow.value = hit > 0 ? mix(0.5, 0.12, step(0, 0.6, hit)) : 0.4;
      const shake = ring(hit, 5, 34);
      arms[1].g.rotation.set(0, 0.07 * shake, 0.02 * shake);
      arms[1].glow.value = 0.25 + (hit > 0 ? 1.1 * Math.exp(-hit * 2) : 0);
      const flag = pop((hit - 0.06) / 0.34, 1.9);
      NO.visible = hit > 0.06;
      NO.scale.setScalar(Math.max(0.001, flag));
      NO.position.y = HAND + 0.1 + 0.9 * flag;
      NO.rotation.z = -0.05 + 0.05 * ring(hit - 0.2, 3, 12);
      no.value = 0.6 + (hit > 0 ? 0.8 * Math.exp(-hit * 2.2) : 0);

      // The committee's card waits a moment, goes under the arm and up on to the board.
      const k1 = lin(NEXT, WAIT, t), k2 = lin(THROUGH - 0.12, JUMP, t), u = t - JUMP, k = clamp(u / FLY), late = t - LANDS;
      at.set(-LANE, STAY, mix(mix(START, 1.5, 1 - (1 - k1) * (1 - k1)), -1.7, k2 * k2));
      const goal = vec(px(0), UP + BH / 2 + py, BACK_ + 0.46), y = yes.card.g;
      if (u > 0) at.set(mix(-LANE, goal.x, k), STAY + ((goal.y - STAY) / FLY + (G * FLY) / 2) * u * (k < 1 ? 1 : 0) - (k < 1 ? (G * u * u) / 2 : 0), mix(-1.7, goal.z, k * (2 - k)));
      if (k >= 1) at.copy(goal).setZ(goal.z + 0.2 * Math.max(0, ring(late, 9, 24)));
      y.position.copy(at);
      y.rotation.set(k < 1 && u > 0 ? -Math.PI * 2 * step(0, 0.95, k) : 0, 0, 0);
      yes.card.glow.value = 0.42 + (late > 0 ? 0.8 * Math.exp(-late * 1.8) : 0);
      const lift = t < CLOSE ? 1.2 * pop((t - OPEN) / 0.42, 1.2) * (t > OPEN ? 1 : 0) : 1.2 - shut(t - CLOSE);
      arms[0].g.rotation.set(0, 0, -lift);
      arms[0].glow.value = 0.25 + 0.4 * step(OPEN, OPEN + 0.2, t) * (1 - step(CLOSE, CLOSE + 0.6, t));
      // Newest first: the others make room.
      old.forEach((o, i) => {
        const m = step(LANDS - 0.34 - i * -0.0, LANDS - 0.04, t), wave = late > 0 ? 0.3 * Math.exp(-(((late - 0.12 * (i + 1)) / 0.1) ** 2)) : 0;
        o.g.position.set(mix(px(i), px(i + 1), m), py, 0.46 + wave);
        o.glow.value = 0.3 + wave;
      });
      board.rotation.x = -0.02 * ring(late, 6, 22);
      lamp.value = 0.3 + (late > 0 ? 0.7 * Math.exp(-late * 1.4) : 0);
      warn.value = hit > 0 ? 0.9 * Math.exp(-hit * 1.3) : 0;
    },
    shots: tall
      ? [see(-1, [0, 4.2, 0], 30, 0.24, 28, 0.14), see(BUMP, [0.2, 3.8, 0], 30, 0.26, 28, 0.06), see(END, [0, 3.5, 0], 30.4, 0.28, 28)]
      : [see(-1, [4, 3.1, 0], 19.4, 0.18, 28, 0.2), see(BUMP, [5.1, 2.8, 0], 19, 0.2, 28, 0.08), see(LANDS, [4.6, 3, 0], 19.6, 0.22, 28, 0.02), see(END, [4.2, 2.8, 0], 20.6, 0.24, 28)],
  };
}

const world: World = { story, closer };
export default world;
