import * as THREE from "three";
import { path as places } from "../content";
import { BALL, type Mirrored } from "./ball";
import type { Chapter } from "./chapter";
import { ring } from "./maths";
import { G, inCup } from "./name";
import { block, box, chrome, dominoes, fall, group, paint, put, railway, rod, solid, spring, vec, type Domino } from "./parts";
import { colour, lacquer } from "./set";
import { see } from "./shots";
import { Tape } from "./tape";
import { topple } from "./topple";
import { track } from "./track";
import { lettering, smallFont, widthOf } from "./type";
import { type Hit } from "./score";

const TIP = 0.42; // seconds the cup before takes to let go
const THICK = 0.5, LONG = 5.2, PITCH = 6.1, PIER = 0.5; // the drawbridges, how far apart they are, and what they rest on
const TOP = PIER + THICK; // the road

export interface Led extends Chapter {
  goal: THREE.Vector3;
  dir: 1 | -1;
  /** The slab that stays up: where it starts and ends along the run, measured from the dish, and how high it is. */
  wall: { near: number; far: number; top: number };
}

/** Five drawbridges fall just ahead of the ball, one for each place she has been. The sixth is where she is now, and it stays up. */
export function buildLed(tall: boolean, before: Chapter): Led {
  const { goal: cup0, dir } = before as Chapter & { goal: THREE.Vector3; dir: 1 | -1 }, T0 = before.events.END;
  const root = new THREE.Group(), seen: Mirrored[] = [], own: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (own.push(x), x);
  /** `f` along the run, `r` to the right on the screen, once the camera is behind the ball. */
  const W = (f: number, y: number, r = 0) => vec(cup0.x + dir * f, y, cup0.z + dir * r);
  /** A group whose own x points along the run and whose z points to the right. */
  const facing = (f: number, y: number, r = 0) => {
    const p = W(f, y, r), g = group(root, p.x, p.y, p.z);
    if (dir < 0) g.rotation.y = Math.PI;
    return g;
  };
  // Lettering that is read from behind the ball, on something upright and on something flat.
  const upright = new THREE.Matrix4().makeBasis(vec(0, 0, 1), vec(0, 1, 0), vec(-1, 0, 0)), lying = new THREE.Matrix4().makeBasis(vec(0, 0, 1), vec(1, 0, 0), vec(0, 1, 0));

  // ---------- the road ----------
  // The road starts far enough off that nothing of it shows while the stop before is at rest.
  const WIDE = 18, EDGE = tall ? 15 : 7.4, FIRST = EDGE + 8.5, many = places.length, last = many - 1;
  const hinge = (k: number) => FIRST + PITCH * k, DISH = hinge(last - 1) + LONG + 0.2 + 1.5, GATE = DISH + 1.75;
  const start = inCup(cup0), pts = [start, start.clone().add(vec(dir * 0.45, -0.03, 0)), start.clone().add(vec(dir * 1.2, -0.3, 0))];
  // A phone lets it drop to the floor and roll up a short piece of rail.
  if (tall) pts.push(W(3, BALL + 0.35), W(4.2, BALL), W(7, BALL), W(EDGE - 3.6, BALL), W(EDGE - 1.6, TOP * 0.6 + BALL));
  else pts.push(W(2.6, TOP + BALL + 0.2));
  pts.push(W(EDGE + 0.4, TOP + BALL));
  for (let f = EDGE + 3; f < DISH - 1.6; f += 3) pts.push(W(f, TOP + BALL));
  pts.push(W(DISH - 1.25, TOP + BALL));
  const run = track(pts, { t0: T0 + TIP, v0: 4.4, g: 34, drag: 0.0012, slowest: tall ? 8 : 3.5 }), along = (p: THREE.Vector3) => dir * (p.x - cup0.x);
  let a = 0;
  while (along(run.P[a]) < (tall ? EDGE - 3.9 : 1.1)) a++;
  let b = a;
  while (along(run.P[b]) < EDGE - 0.1) b++;
  railway(run, root, { from: a, to: b, every: 99 });
  const reach = (f: number) => run.when((p) => along(p) >= f);
  const PRESS = reach(EDGE + 1.1), LAND = PRESS;

  // ---------- when each bridge falls ----------
  const drop = fall(LONG, 1.15), falls: number[] = [];
  for (let k = 0; k < last; k++) falls.push(k ? falls[k - 1] + drop.lands : PRESS);
  // Never early: the ball must find a road under it, but the falling should happen under its nose.
  const late = Math.min(...falls.map((t, k) => reach(hinge(k) - 0.7) - (t + drop.lands)));
  const lets = falls.map((t, k) => t + Math.max(0, late) * (k ? 1 : 0.6)), lands = lets.map((t) => t + drop.lands), THUMP = lands[last - 1];

  // ---------- the ball ----------
  const tape = new Tape(T0 + TIP, BALL), p = vec(0, 0, 0);
  for (let t = tape.t; t < run.end; t = tape.t) tape.add(run.pos(t, p));
  // It drops into a dish, bumps the last one, and rolls back and forth until it lies still.
  const CURVE = 1.375, HIGH = TOP + 1.125, wall = Math.asin(1.25 / CURVE);
  let angle = -wall, turn = run.v[run.n] / CURVE, BUMP = 0;
  for (let i = 0; i < 240 * 2.4; i++) {
    turn += (((-5 / 7) * G * Math.sin(angle)) / CURVE - turn * (BUMP ? 1.9 : 0.12)) * Tape.dt;
    angle += turn * Tape.dt;
    if (angle > wall && turn > 0) {
      BUMP ||= tape.t;
      angle = wall;
      turn *= -0.36;
    }
    tape.add(p.copy(W(DISH + CURVE * Math.sin(angle), HIGH - CURVE * Math.cos(angle))));
  }
  const END = tape.t, goal = W(DISH, HIGH - CURVE + 0.36);

  // ---------- the first landing, with the title on it ----------
  const deep = FIRST - 0.05 - EDGE, landing = facing((EDGE + FIRST - 0.05) / 2, 0), title = ["Where", "it led"], size = (WIDE - 2.6) / Math.max(...title.map((x) => widthOf(x, 1)));
  const glowT = { value: 0 }, dark = keep(lacquer("ink", { roughness: 0.45 }));
  put(block(deep, TOP, WIDE, 0.14), dark, landing, 0, TOP / 2, 0);
  const big = Math.min(size, 3.5), pale = keep(lacquer("cream", { roughness: 0.8, clearcoat: 0 }, { glow: glowT }));
  title.forEach((x, i) => (put(lettering(x, big, { curve: 12 }).applyMatrix4(lying), pale, landing, big * (0.52 - i * 1.02), TOP + 0.012, -WIDE / 2 + 1.1).castShadow = false));
  seen.push(box(landing, 0, TOP / 2, 0, deep, TOP, WIDE, colour("ink")));
  const button = put(rod(0.42, 0.24, 0.38), paint("red"), root);
  const spot = W(EDGE + 1.1, 0);

  // ---------- piers ----------
  for (let k = 1; k < last; k++) {
    const g = facing(hinge(k), 0);
    put(block(1.75, PIER, WIDE + 0.9, 0.1), dark, g, -0.7, PIER / 2, 0);
    put(block(PITCH - LONG - THICK - 0.08, THICK, WIDE, 0.05), dark, g, -(PITCH - LONG + THICK) / 2, PIER + THICK / 2, 0);
  }
  // The last pier has a hole for the dish. Its front is low, so the last bridge can rest there.
  const quay = facing(DISH, 0), ledge = -(DISH - hinge(last - 1) - LONG) + 0.05, side = WIDE / 2 + 0.45, hole = new THREE.Path();
  const end = new THREE.Shape([[ledge, -side], [3.6, -side], [3.6, side], [ledge, side]].map(([x, y]) => new THREE.Vector2(x, y)));
  hole.absarc(0, 0, 1.5, 0, Math.PI * 2, true);
  end.holes.push(hole);
  put(solid(end, 0, TOP, 0.06, 40).rotateX(-Math.PI / 2), dark, quay);
  put(block(1.3, PIER, WIDE + 0.9, 0.1), dark, quay, ledge - 0.6, PIER / 2, 0);
  const dish: THREE.Vector2[] = [], RHO = 1.875;
  for (let i = 0; i <= 24; i++) {
    const x = (i / 24) * 1.5;
    dish.push(new THREE.Vector2(x, TOP + RHO - 0.75 - Math.sqrt(RHO * RHO - x * x)));
  }
  dish.push(new THREE.Vector2(1.62, TOP + 0.05), new THREE.Vector2(1.66, TOP));
  const bowl = put(new THREE.LatheGeometry(dish, 64), paint("red", { side: THREE.DoubleSide }), quay), coil = put(spring(1), chrome, quay, 0, 0.02, 0);

  // ---------- the bridges ----------
  const fit = (most: number, words: string[], face?: typeof smallFont) => Math.min(most, (WIDE - 2) / Math.max(...words.map((x) => widthOf(x, 1, { face }))));
  const nameSize = fit(2.05, places.slice(0, last).map((x) => x.name)), whenSize = fit(1.32, places.map((x) => x.when), smallFont);
  const bridges = places.slice(0, last).map((x, k) => {
    const g = facing(hinge(k), PIER), tip = group(g), glow = { value: 0 }, skin = keep(lacquer("cream", { roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.3 }, { glow })), ink = keep(lacquer("ink", { roughness: 0.85, clearcoat: 0 }, { glow }));
    const m = put(block(THICK, LONG, WIDE, 0.12), skin, tip, -THICK / 2, LONG / 2, 0);
    for (const [text, s, y, face] of [[x.name, nameSize, LONG * 0.64, undefined], [x.when, whenSize, LONG * 0.24, smallFont]] as const) {
      const word = put(lettering(text, s, { face, curve: 8 }).applyMatrix4(upright), ink, tip, -THICK - 0.012, y, -WIDE / 2 + 1);
      word.castShadow = false;
    }
    seen.push(box(tip, -THICK / 2, LONG / 2, 0, THICK, LONG, WIDE, colour("cream"), 0, glow));
    return { tip, m, glow };
  });

  // ---------- where she is now ----------
  const now = places[last], TALL = tall ? 11.5 : 10.5, GW = WIDE, stand = facing(GATE, TOP), gate = group(stand), glowG = { value: 0 };
  const redSkin = keep(lacquer("red", { roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.25 }, { glow: glowG })), white = keep(lacquer("cream", { roughness: 0.8, clearcoat: 0 }, { glow: glowG }));
  const slab = put(block(1.1, TALL, GW, 0.2), redSkin, gate, 0.55, TALL / 2, 0);
  const huge = Math.min((GW - 3) / widthOf(now.name, 1), (TALL - 4.2) / 0.72);
  put(lettering(now.name, huge, { curve: 16 }).applyMatrix4(upright), white, gate, -0.012, TALL * 0.6 + huge * 0.07, -GW / 2 + 1.3).castShadow = false;
  put(lettering(now.when, Math.min(1.42, whenSize * 1.15), { face: smallFont, curve: 8 }).applyMatrix4(upright), white, gate, -0.012, 1.25, -GW / 2 + 1.4).castShadow = false;
  seen.push(box(gate, 0.55, TALL / 2, 0, 1.1, TALL, GW, colour("red"), 0, glowG));

  // ---------- one mentor, seven students ----------
  const left = -WIDE / 2, at3 = places.findIndex((x) => x.id === "unicode"), at5 = places.findIndex((x) => x.id === "hackniche");
  const h = Array.from({ length: 8 }, (_, i) => 0.85 * Math.pow(1.24, i)), sizes = h.map((x) => ({ h: x, t: x * 0.17, w: x * 0.56 })), glowS = sizes.map(() => ({ value: 0 }));
  const gaps = h.map((x, i) => (i < 7 ? sizes[i + 1].t + x * 0.42 : 0)), touch = h.map((x, i) => (i < 7 ? Math.asin((gaps[i] - sizes[i + 1].t) / x) : 0)), beats = h.map((x) => 0.12 * Math.sqrt(x));
  const pushed = [lands[at3]];
  for (let i = 1; i < 8; i++) pushed.push(pushed[i - 1] + beats[i - 1]);
  const lastFall = fall(h[7], 1.4, 0.2);
  let f = hinge(at3) + 0.6;
  const pupils = sizes.map((s, i) => {
    const g = group(facing(f, 0, left - 2.6));
    f += gaps[i];
    put(block(s.t, s.h, s.w, s.t * 0.2), keep(lacquer(i ? "butter" : "red", {}, { glow: glowS[i] })), g, -s.t / 2, s.h / 2, 0);
    return g;
  });
  const leaning = new Float32Array(8);

  // ---------- forty teams ----------
  const small = { h: 1.25, w: 0.66, t: 0.2 }, step2 = 0.58, teams = 40, chain = topple({ h: small.h, t: small.t, s: step2 }), BEAT2 = 0.034;
  const wind = [vec(0, 0, 0), vec(3.4, 0, 0), vec(6.3, 0, -0.1), vec(7.1, 0, -0.95), vec(6.3, 0, -1.8), vec(3.4, 0, -1.9), vec(0.6, 0, -1.8), vec(-0.2, 0, -2.65), vec(0.6, 0, -3.5), vec(3.4, 0, -3.6), vec(9, 0, -3.6)];
  const bend = new THREE.CatmullRomCurve3(wind, false, "centripetal"), length = bend.getLength(), rows: Domino[] = [], GO = lands[at5];
  for (let i = 0; i < teams - 2; i++) {
    const u = (i * step2) / length, q = bend.getPointAt(u), d = bend.getTangentAt(u), w = W(hinge(at5) - 0.6 + q.x, 0, left - 1.7 + q.z);
    rows.push({ x: w.x, y: 0, z: w.z, heading: -Math.atan2(dir * d.z, dir * d.x), colour: colour("lilac"), lean: (R) => chain.phi(teams - 3 - i, (R - GO) / BEAT2 - i) });
  }
  const crowd = dominoes(rows, small, root), glow2 = { value: 0 };
  // The two that are still standing: hers is number 2.
  for (const [i, n] of [[0, "2"], [1, "1"]] as const) {
    const u = Math.min(1, ((teams - 3) * step2 + 2.1 + i * 1.75) / length), q = bend.getPointAt(u), g = facing(hinge(at5) - 0.6 + q.x, 0, left - 1.7 + q.z);
    put(block(0.42, 2.7, 1.55, 0.09), keep(lacquer(i ? "cream" : "red", {}, i ? undefined : { glow: glow2 })), g, 0, 1.35, 0);
    put(lettering(n, 1.7, { align: "middle", curve: 10 }).applyMatrix4(upright), keep(lacquer(i ? "ink" : "cream", { roughness: 0.8, clearcoat: 0 }, i ? undefined : { glow: glow2 })), g, -0.222, 1.42, 0).castShadow = false;
  }

  // ---------- at any moment ----------
  const lift = new Float32Array(many), lit = (R: number, T: number) => (R <= T ? 0 : (1 - Math.exp(-(R - T) * 14)) * (0.9 + 0.8 * Math.exp(-(R - T) * 4)));
  const over = lets.map((_, k) => reach(hinge(k)));
  function set(R: number) {
    button.position.set(spot.x, TOP + 0.02 - 0.12 * Math.min(1, Math.max(0, (R - PRESS + 0.05) / 0.06)), spot.z);
    glowT.value = lit(R, PRESS);
    bridges.forEach((x, k) => {
      x.tip.rotation.z = -drop.at(R - lets[k]) + lift[k] * 0.16;
      x.glow.value = lit(R, over[k]) + lift[k] * 0.4;
    });
    // It takes the thump of the last bridge and then the ball, rocks, and stands.
    gate.rotation.z = -0.045 * ring(R - THUMP, 2.6, 11) - 0.07 * ring(R - BUMP, 1.9, 9.5) - lift[last] * 0.035;
    glowG.value = lit(R, BUMP) + lift[last] * 0.35;
    for (let i = 7; i >= 0; i--) {
      const u = (R - pushed[i]) / beats[i];
      if (i === 7) leaning[i] = lastFall.at(R - pushed[i]);
      else if (u <= 1) leaning[i] = u <= 0 ? 0 : touch[i] * (0.5 * u + 0.5 * u * u);
      else leaning[i] = leaning[i + 1] + Math.asin((gaps[i] * Math.cos(leaning[i + 1]) - sizes[i + 1].t) / h[i]);
      pupils[i].rotation.z = -leaning[i];
      glowS[i].value = lit(R, pushed[i]);
    }
    crowd.set(R);
    glow2.value = lit(R, GO + BEAT2 * teams);
  }

  // ---------- the camera ----------
  // It lets the ball run past underneath, turns round after it, and follows along the road.
  const X = (q: number) => cup0.x + dir * q, back = -Math.PI / 2;
  const at = (t: number, q: number, y: number, r: number, height: number, pitch: number, fov: number, yaw: number, room = 0) => see(t, [X(q), y, cup0.z + dir * r], height, pitch, fov, dir * yaw, 0, room);
  const k = tall ? 1.55 : 1;
  const shots = [
    at(T0 + 0.75, 2.5, 1.5, 0, 19 * k, 0.72, 34, 0.7),
    ...(tall ? [at(reach(7), 8.5, 1, 0, 19 * k, 0.6, 34, 0.15)] : []),
    at(PRESS + 0.25, EDGE + 3.3, 1.5, 0, 19 * k, 0.5, 34, -0.35),
    at(over[0], hinge(0) + 2, 1.5, 0, 20 * k, 0.5, 34, -1.02),
    at(over[2], hinge(2) + 3, 1.5, -2, 23 * k, 0.56, 34, -1.3),
    at(over[4], hinge(4) + 3, 2.4, -2, 24 * k, 0.46, 34, -1.42),
    at(BUMP + 0.15, GATE - 2, 4.4, 0, 21 * k, 0.3, 34, back),
    ...(tall
      ? [END - 0.9, END].map((t, i) => at(t, hinge(2) + 0.6, 0, -1.5, 54.5 + i * 0.5, 0.8, 30, back, 0.3))
      : [END - 0.9, END].map((t, i) => at(t, hinge(2) + 1.6, 1.6, 9.8, 45.5 + i * 0.4, 0.8, 30, back))),
  ];

  return {
    root, set, tape, seen, shots, goal, dir, landed: spot,
    score: [[PRESS, "thud"], ...lands.map((t): Hit => [t, "wood"]), ...pushed.map((t): Hit => [t, "wood", 0.5]), [THUMP, "thud"], [BUMP, "cup"]],
    wall: { near: GATE - DISH, far: GATE - DISH + 1.1, top: TOP + TALL },
    tip(up) {
      bowl.position.y = up;
      coil.scale.y = 0.24 + up;
    },
    tipping: (R) => dir * 1.62 * Math.min(1, Math.max(0, (R - T0) / (TIP * 1.15))) ** 2,
    events: { START: T0, LAND, SHOW: BUMP + 0.9, CLEAR: LAND + 1.3, PRESS, THUMP, BUMP, CUPPED: BUMP, END },
    lamps: [
      ...bridges.map((x, i) => ({ x: W(hinge(i) + 2.5, 0, (i % 2 ? 1 : -1) * (WIDE / 2 + 1)).x, y: 0, z: W(0, 0, (i % 2 ? 1 : -1) * (WIDE / 2 + 1)).z, colour: colour("cream"), glow: x.glow })),
      { x: W(GATE - 1, 0).x, y: 0, z: W(0, 0, WIDE / 2 + 2).z, colour: colour("red"), glow: glowG },
    ],
    under: {
      points: places.map((_, i) => (i < last ? W(hinge(i) + LONG * 0.5, TOP, WIDE / 2 + 1.1) : W(GATE, TOP + TALL * 0.55, WIDE / 2 + 1.1))),
      fits: (q, w) => !tall && q[0].x + 290 < w && Math.min(...q.slice(1).map((z, i) => q[i].y - z.y)) > 60,
    },
    touch: {
      things: [...bridges.map((x) => x.m), slab],
      hover(i, dt) {
        let moving = false;
        for (let n = 0; n < many; n++) {
          const to = n === i ? 1 : 0, d = to - lift[n];
          if (Math.abs(d) < 1e-3) lift[n] = to;
          else {
            lift[n] += d * (1 - Math.exp(-dt * 13));
            moving = true;
          }
        }
        return moving;
      },
    },
    dispose() {
      root.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
      own.forEach((x) => x.dispose());
    },
  };
}
