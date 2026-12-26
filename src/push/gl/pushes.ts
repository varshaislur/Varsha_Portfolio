import * as THREE from "three";
import { commits, repos } from "../commits";
import { work } from "../content";
import { BALL, type Mirrored } from "./ball";
import type { Chapter } from "./chapter";
import type { Led } from "./led";
import { clamp, step } from "./maths";
import { G, inCup, makeBowl } from "./name";
import { box, chrome, dominoes, group, put, railway, rod, solid, vec, type Domino } from "./parts";
import { colour, lacquer } from "./set";
import { see } from "./shots";
import { Tape } from "./tape";
import { topple } from "./topple";
import { track } from "./track";
import { lettering, widthOf } from "./type";

const SINK = 0.36, KICK = 0.09, UP = 1.05; // how long the dish sinks, how long it pushes, and how far it comes up
const TILE = { h: 1.5, w: 1.3, t: 0.2 }, GAP = 0.66, ARM = 1.8, INNER = 2.9; // one commit, the distance to the next, and the shape of the spiral
const D = 1; // the height of the round table
/** How far the pole in the middle of the table lifts the bowl. */
export const LIFT = 8;

/** One domino for every public commit, on a round table. The oldest is outside, the newest in the middle. */
export function buildPushes(tall: boolean, before: Chapter): Chapter & { goal: THREE.Vector3; dir: 1 | -1 } {
  const { goal: cup0, dir, wall } = before as Led, T0 = before.events.END, dt = Tape.dt;
  const root = new THREE.Group(), seen: Mirrored[] = [], own: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (own.push(x), x);
  /** `f` along the run, `r` to the right on the screen. */
  const W = (f: number, y: number, r = 0) => vec(cup0.x + dir * f, y, cup0.z + dir * r);
  const all = commits.flatMap(([day, repo, n]) => Array.from({ length: n }, () => ({ day, repo }))), N = all.length;

  // ---------- over the wall ----------
  const tape = new Tape(T0, BALL), low = inCup(cup0), UPS = T0 + SINK + KICK;
  const lift = (R: number) => {
    const u = R - T0, k = u - SINK;
    if (u <= 0) return 0;
    if (k <= 0) return -0.2 * step(0, SINK, u);
    if (k <= KICK) return -0.2 + (UP + 0.2) * (k / KICK) ** 2;
    return UP * Math.exp(-(k - KICK) * 5) * Math.cos((k - KICK) * 21);
  };
  while (tape.t < UPS) tape.add(vec(low.x, low.y + lift(tape.t), low.z));
  const y0 = low.y + UP, mid = (wall.near + wall.far) / 2, part = ((wall.far - wall.near) / 2 + BALL) / mid;
  const rise = (wall.top + BALL + 0.5 - y0) / (1 - part * part), tUp = Math.sqrt((2 * rise) / G), vx = mid / tUp, TOPS = UPS + tUp;
  const meet = 7.4, down = Math.sqrt((2 * (y0 + rise - meet)) / G), OFF = TOPS + down, x1 = vx * (tUp + down);
  while (tape.t < OFF) {
    const u = tape.t - UPS;
    tape.add(W(vx * u, y0 + G * tUp * u - (G / 2) * u * u));
  }

  // ---------- the round table ----------
  const RO = Math.sqrt((N * GAP * ARM) / Math.PI + INNER * INNER), DISC = RO + 1.5, FAR = x1 + (tall ? 25 : 21), C = W(FAR, 0, RO);
  const disc = new THREE.Shape(), hole = new THREE.Path();
  disc.absarc(0, 0, DISC, 0, Math.PI * 2, false);
  hole.absarc(0, 0, 0.95, 0, Math.PI * 2, true);
  disc.holes.push(hole);
  const plate = put(solid(disc, 0, D, 0.12, 160).rotateX(-Math.PI / 2), keep(lacquer("ink", { roughness: 0.5 })), group(root, C.x, 0, C.z));
  const goal = vec(C.x, D, C.z);
  const bowl = makeBowl(root, goal), pole = put(rod(0.17, 1).translate(0, 0.5, 0), chrome, root, C.x, 0, C.z);
  seen.push(box(group(root, C.x, 0, C.z), 0, D / 2, 0, DISC * 1.7, D, DISC * 1.7, colour("ink")));

  /** A place on the spiral, `s` along it from the first domino, and which way it runs there. */
  const turns: number[] = [0], ds = 0.05, arc = N * GAP, radius = (a: number) => RO - (ARM * a) / (Math.PI * 2);
  while (turns.length * ds < arc + 12) turns.push(turns[turns.length - 1] + ds / Math.max(0.5, radius(turns[turns.length - 1])));
  const angle = (s: number) => {
    const x = clamp(s / ds, 0, turns.length - 2), i = Math.floor(x);
    return s < 0 ? s / RO : turns[i] + (turns[i + 1] - turns[i]) * (x - i);
  };
  const on = (a: number, r: number, y: number) => vec(C.x + dir * r * Math.sin(a), y, C.z - dir * r * Math.cos(a));

  // ---------- the ramp down to it ----------
  const edge = FAR - Math.sqrt(DISC * DISC - RO * RO), floor = D + BALL, steep = vec(dir * vx, -G * down, 0).normalize(), start = W(x1, meet), wide = 6.4;
  const pts = [start, start.clone().addScaledVector(steep, 0.8)];
  for (let i = 2; i <= 9; i++) pts.push(W(x1 + 0.12 + wide * (1 - Math.cos((i / 9) * (Math.PI / 2))), floor + (meet - floor) * (1 - Math.sin((i / 9) * (Math.PI / 2)))));
  for (let f = x1 + wide + 3; f < edge; f += 3) pts.push(W(f, floor));
  pts.push(W(edge + 0.3, floor));
  const ramp = track(pts, { t0: OFF, v0: Math.hypot(vx, G * down), g: G, bank: 0, finish: 27 }), p = vec(0, 0, 0);
  const rails = railway(ramp, root, { ground: () => 0, every: 4, pick: (q) => dir * (q.x - cup0.x) < edge - 0.4 });
  while (tape.t < ramp.end) tape.add(ramp.pos(tape.t, p));
  const LAND = ramp.when((q) => dir * (q.x - cup0.x) > x1 + wide - 0.5), landed = W(x1 + wide, 0);

  // ---------- the wave ----------
  // It keeps the speed the ball brings, and slows a little where the bends get tight.
  const HIT = ramp.end + (FAR - TILE.t / 2 - BALL - edge - 0.3) / 27, front: number[] = [0];
  const pace = (s: number) => 11 + 2.05 * radius(angle(s));
  while (front[front.length - 1] < N + 14) front.push(front[front.length - 1] + (pace(Math.min(arc, front[front.length - 1] * GAP)) / GAP) * dt);
  /** How many dominoes the wave has reached. */
  const reached = (R: number) => {
    const x = (R - HIT) / dt, i = Math.floor(x);
    return x < 0 ? x * dt * 40 : i >= front.length - 1 ? front[front.length - 1] + 20 * (R - HIT - (front.length - 1) * dt) : front[i] + (front[i + 1] - front[i]) * (x - i);
  };
  const chain = topple({ h: TILE.h, t: TILE.t, s: GAP }), LAST = HIT + front.findIndex((x) => x >= N) * dt;

  // ---------- the ball rides over what has fallen ----------
  /** How high the middle of the ball is when it lies on whatever is under it. */
  const support = (s: number, R: number) => {
    let y = BALL;
    const n = reached(R), at = Math.floor(s / GAP);
    for (let i = Math.max(0, at - 4); i <= Math.min(N - 1, at + 1); i++) {
      const a = chain.phi(N - 1 - i, n - i), x0 = i * GAP + TILE.t / 2 - TILE.t * Math.cos(a), h0 = TILE.t * Math.sin(a);
      for (let k = 0; k <= 12; k++) {
        const x = x0 + (k / 12) * TILE.h * Math.sin(a) - s;
        if (Math.abs(x) < BALL) y = Math.max(y, h0 + (k / 12) * TILE.h * Math.cos(a) + Math.sqrt(BALL * BALL - x * x));
      }
    }
    return y;
  };
  const ways: number[] = [], heights: number[] = [], touch0 = -TILE.t / 2 - BALL;
  for (let R = tape.t; R < HIT; R += dt) {
    ways.push(touch0 - (HIT - R) * 27);
    heights.push(BALL);
  }
  for (let R = HIT, s = touch0; s < arc + 0.9; R += dt) {
    const behind = 0.6 + 4.9 * (1 - Math.exp(-(R - HIT) * 1.7)), n = reached(R) * GAP;
    s = Math.max(s, n - behind);
    ways.push(s);
    heights.push(support(s, R));
  }
  // Too fast to feel each one: it glides over the bumps.
  let calm = heights;
  for (let k = 0; k < 3; k++) calm = calm.map((_, i) => {
    let sum = 0;
    for (let j = -14; j <= 14; j++) sum += calm[clamp(i + j, 0, calm.length - 1)];
    return sum / 29;
  });
  const flat = (s: number) => (s < 0 ? W(FAR + s, 0) : on(angle(s), radius(angle(s)), 0));
  ways.forEach((s, i) => tape.add(flat(s).setY(D + calm[i])));

  // Off the end of the row, once round the bowl and in.
  const s1 = ways[ways.length - 1], v1 = (s1 - ways[ways.length - 2]) / dt;
  let a1 = angle(s1), r1 = radius(a1), w1 = v1 / r1, fall = calm[calm.length - 1], vr = (ARM / (Math.PI * 2)) * w1, CUPPED = 0;
  for (let i = 0; i < 240 * 2.6 && !(CUPPED && tape.t > CUPPED + 1.15); i++) {
    if (r1 > 0.36) {
      vr += 4.4 * dt;
      w1 += (Math.min(11, v1 / Math.max(1.3, r1)) - w1) * dt * 6;
      r1 = Math.max(0.36, r1 - vr * dt);
    } else {
      CUPPED ||= tape.t;
      r1 = 0.36;
      w1 *= 1 - 1.5 * dt;
    }
    a1 += w1 * dt;
    fall = Math.max(BALL, fall - (fall - BALL) * 9 * dt);
    const u = CUPPED ? tape.t - CUPPED : 0, rim = clamp(0.95 - r1, 0, BALL), roll = 0.36 * Math.exp(-u * 2.6);
    tape.add(CUPPED ? on(a1, roll, D - Math.sqrt(0.36 * 0.36 - roll * roll)) : on(a1, r1, D + fall - BALL + Math.sqrt(BALL * BALL - rim * rim)));
  }
  const END = tape.t;

  // ---------- the dominoes ----------
  const kinds = work.length + 1, glows = Array.from({ length: kinds }, () => ({ value: 0 })), raised = new Float32Array(kinds);
  const kind = all.map(({ repo }) => {
    const i = work.findIndex((x) => x.id === repos[repo]);
    return i < 0 ? kinds - 1 : i;
  });
  const tints = [...work.map((x) => colour(x.colour)), colour("cream")], red = colour("red");
  const row: Domino[] = all.map(({ repo }, i) => {
    const a = angle(i * GAP), q = on(a, radius(a), D), a2 = angle(i * GAP + 0.1), to = on(a2, radius(a2), D);
    // The last ones are this site.
    return { x: q.x, y: D, z: q.z, heading: -Math.atan2(to.z - q.z, to.x - q.x), colour: repo === "Varsha_Portfolio" ? red : tints[kind[i]], lean: (R) => chain.phi(N - 1 - i, reached(R) - i), lit: () => raised[kind[i]] * 1.5 };
  });
  const tiles = dominoes(row, TILE, root, 0.95);

  // ---------- the title ----------
  const lying = new THREE.Matrix4().makeBasis(vec(0, 0, dir), vec(dir, 0, 0), vec(0, 1, 0)), glowT = { value: 0 }, skin = keep(lacquer("red", { roughness: 0.7, clearcoat: 0.2 }, { glow: glowT }));
  const lines = tall ? ["Every push"] : ["Every", "push"], big = tall ? (DISC * 2) / widthOf(lines[0], 1) : 4.8;
  lines.forEach((x, i) => {
    const at = tall ? W(FAR + DISC + 1.2 + big * 0.52, 0.02, RO - DISC) : W(FAR + DISC - big * (0.26 + i * 1.02), 0.02, RO + DISC + 2.4);
    put(lettering(x, big, { curve: 14 }).applyMatrix4(lying), skin, root, at.x, at.y, at.z).castShadow = false;
  });

  // All of it waits under the floor, and comes up while the ball is in the air.
  const DEEP = meet + 1.4, RISE = [T0 + 0.12, OFF - 0.12];
  function set(R: number) {
    const up = clamp((R - RISE[0]) / (RISE[1] - RISE[0]));
    root.position.y = -DEEP * (1 - up) ** 2.4;
    // On a phone the words go where the ramp was, which is out of the picture by then.
    rails.visible = !tall || R < HIT + 1.3;
    row.forEach((d, i) => (d.y = D + raised[kind[i]] * 0.75));
    tiles.set(R);
    glowT.value = R <= HIT ? 0 : 0.95 * (1 - Math.exp(-(R - HIT) * 5));
    glows.forEach((g, i) => (g.value = 0.9 * step((i / kinds) * N, (i / kinds) * N + 30, reached(R))));
  }

  // ---------- the camera ----------
  const back = -Math.PI / 2, k = tall ? 1.7 : 1;
  const at = (t: number, f: number, y: number, r: number, height: number, pitch: number, fov: number, yaw: number, room = 0) => see(t, [cup0.x + dir * f, y, cup0.z + dir * r], height, pitch, fov, dir * yaw, 0, room);
  // From the first domino on, the table stays on the left, or on top on a phone, and the words have the rest.
  const table = (t: number, height: number, pitch: number, yaw: number) => (tall ? at(t, FAR - 0.165 * height, 0, RO, height, pitch, 30, yaw, 0.3) : at(t, FAR - 0.6, 0, RO + height * 0.385, height, pitch, 30, yaw));
  const shots = [
    at(UPS + 0.05, 0.6, 5, 0, 22 * k, 0.4, 34, back + 0.05),
    at(TOPS, 2.4, 11, 1, 27 * k, 0.62, 34, back + 0.05),
    at(OFF + 0.2, x1 + 5, 4, 3, 28 * k, 0.72, 34, back - 0.45),
    at(HIT, FAR - 1, 1, 5, 23 * k, 0.6, 34, back - 1.02),
    table(HIT + 1.5, tall ? 56 : 31, 0.74, back - 0.62),
    table((HIT + LAST) / 2 + 0.8, tall ? 53 : 29.5, 0.86, back - 0.3),
    table(LAST + 0.2, tall ? 54 : 30, 0.98, back - 0.1),
    table(END - 0.6, tall ? 57 : 32.6, 1.08, back),
    table(END, tall ? 57.5 : 33, 1.08, back),
  ];

  const lamps = glows.slice(0, 8).map((glow, i) => {
    const a = (i / 8) * Math.PI * 2, q = on(a, DISC + 1.2, 0);
    return { x: q.x, y: 0, z: q.z, colour: tints[i], glow };
  });
  /** The domino that was hit, or the closest one when it was a near miss: fingers are wider than dominoes. */
  const which = (hit: THREE.Intersection) => {
    if (hit.instanceId !== undefined) return hit.instanceId;
    let best = -1, far = 1.1;
    row.forEach((d, i) => {
      const q = Math.hypot(d.x + Math.cos(d.heading) * 0.5 - hit.point.x, d.z - Math.sin(d.heading) * 0.5 - hit.point.z);
      if (q < far) [best, far] = [i, q];
    });
    return best;
  };
  const named = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

  return {
    root, set, tape, seen, shots, goal, dir, landed, lamps,
    score: [[HIT, "steel"], [CUPPED, "cup"]],
    tipping: lift,
    /** First up, then over. */
    tip(a) {
      const up = Math.min(a, LIFT);
      bowl.position.y = D + up;
      bowl.rotation.z = -dir * (a - up);
      pole.scale.y = D - 0.9 + up;
    },
    count: (R) => clamp(Math.floor(reached(R)) + 1, 0, N),
    events: { START: T0, LAND, SHOW: HIT + 1.1, CLEAR: HIT + 0.1, UPS, TOPS, OFF, HIT, LAST, CUPPED, END },
    touch: {
      things: [tiles.mesh, plate],
      pick: (hit) => kind[which(hit)] ?? -1,
      say(hit) {
        const at = which(hit);
        if (at < 0) return "";
        const { day, repo } = all[at], i = work.findIndex((x) => x.id === repos[repo]);
        return `${i < 0 ? repo.replaceAll("_", " ") : work[i].name}, ${named.format(new Date(day))}`;
      },
      hover(i, d) {
        let moving = false;
        for (let n = 0; n < kinds; n++) {
          const to = n === i ? 1 : 0, off = to - raised[n];
          if (Math.abs(off) < 1e-3) raised[n] = to;
          else {
            raised[n] += off * (1 - Math.exp(-d * 13));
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
