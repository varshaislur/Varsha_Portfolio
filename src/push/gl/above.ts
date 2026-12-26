import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Colour } from "../colours";
import { BALL, type Mirrored } from "./ball";
import type { Chapter } from "./chapter";
import { clamp, mix, ring, rng, step } from "./maths";
import { intoCup, makeBowl, makeCup } from "./name";
import { chrome, contains, group, isShared, put, railway, vec } from "./parts";
import type { Places } from "./places";
import { colour, lacquer } from "./set";
import { see } from "./shots";
import { Tape } from "./tape";
import { topple } from "./topple";
import * as toys from "./toys";
import { track } from "./track";
import { CAP, font, widthOf } from "./type";
import { row } from "./score";

const TILE = { h: 1.35, w: 1.08, t: 0.18 }, ROW = 1.2, STEP = 0.75; // one domino, and how far apart they stand
const HIGH = 11; // where the umbrella lets go of the ball
const INKS: Colour[] = ["red", "butter", "sky", "pink", "orange", "mint"];

export interface Above extends Chapter {
  goal: THREE.Vector3;
  /** A place on the screen's own terms, measured from the corner of the field: right, up, and towards the viewer. */
  place(x: number, y: number, z: number): THREE.Vector3;
  turned: number;
  /** Where the last cup stands, in those terms. */
  home: { x: number; y: number; z: number };
}

/** A field of plain dominoes. Their backs are painted, so it is only when they lie down, and only from above, that they say VARSHA. */
export function buildAbove(tall: boolean, before: Chapter): Above {
  const { goal: cup0 } = before as Places, T0 = before.events.END;
  const root = new THREE.Group(), seen: Mirrored[] = [];

  // ---------- which dominoes make the letters ----------
  const lines = tall ? ["VAR", "SHA"] : ["VARSHA"], rows = tall ? 12 : 13, size = (rows * ROW) / CAP, tight = -0.02, margin = tall ? 2.2 : 3.4;
  const long = Math.max(...lines.map((x) => widthOf(x, size, { tight }))), WIDE = long + margin * 2, cols = Math.ceil(WIDE / STEP), deep = 2 + (rows + 3) * lines.length - 3 + 2, DEEP = deep * ROW, many = cols * deep;
  const paint = new Int8Array(many).fill(-1);
  lines.forEach((text, l) => {
    let x = margin + (long - widthOf(text, size, { tight })) / 2;
    [...text].forEach((c, i) => {
      const shapes = font.generateShapes(c, size).map((s) => ({ out: s.getPoints(10), holes: s.holes.map((h) => h.getPoints(10)) })), w = widthOf(c, size), top = 2 + l * (rows + 3);
      for (let k = Math.max(0, Math.floor((x - 1) / STEP)); k < Math.min(cols, (x + w + 1) / STEP); k++)
        for (let r = top; r < top + rows; r++) {
          let hits = 0;
          for (const a of [-0.3, 0, 0.3])
            for (const b of [-0.3, 0, 0.3]) {
              const p = new THREE.Vector2((k + 1 + a) * STEP - x, (top + rows - r - 0.5 + b) * ROW);
              if (shapes.some((s) => contains(s.out, p) && !s.holes.some((h) => contains(h, p)))) hits++;
            }
          if (hits > 4) paint[r * cols + k] = l * 3 + i;
        }
      x += w + tight * size;
    });
  });

  // ---------- where it stands ----------
  // Beyond everything in the stop before, seen the same way round: x to the right, z towards the viewer.
  const corner = tall ? vec(cup0.x - 72 - DEEP, 0, cup0.z + WIDE * 0.32) : vec(cup0.x - 14, 0, cup0.z - 30 - DEEP), turned = tall ? Math.PI / 2 : 0;
  const L = (x: number, y: number, z: number) => (tall ? vec(corner.x + z, y, corner.z - x) : vec(corner.x + x, y, corner.z + z));
  // All of it waits under the floor until the umbrella is on its way.
  const ground = group(root), field = group(ground, corner.x, 0, corner.z);
  field.rotation.y = turned;

  // ---------- under the umbrella ----------
  const FLY = 2.75, EDGE = -TILE.t / 2 - BALL + 0.09, away = L(EDGE, HIGH, -15), kite = group(root), bowl = makeBowl(kite, vec(0, 0, 0)), glow = { value: 0.55 };
  put(new THREE.TorusGeometry(1.02, 0.05, 10, 40, Math.PI).rotateY(Math.PI / 2).scale(1, 1.32, 1), chrome, bowl);
  const holder = group(kite, 0, 1.3, 0), cloth = toys.umbrella(holder, glow, { high: 5.6 });
  if (tall) holder.rotation.y = Math.PI;
  cloth.open(1);
  const LET = T0 + FLY, TIP = 0.42, GO = LET + TIP, ahead = away.clone().sub(cup0).setY(0), axis = vec(ahead.z, 0, -ahead.x).normalize(), spin = new THREE.Quaternion();
  function float(R: number, out: THREE.Vector3) {
    const u = clamp((R - T0) / FLY), on = u * u * (3 - 2 * u), up = 13 * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 1.15;
    out.lerpVectors(cup0, away.clone().setY(HIGH - BALL + 0.86), on ** 1.25);
    out.y += up;
    // It hangs back when it sets off, and swings when it stops.
    spin.setFromAxisAngle(axis, 0.2 * Math.sin(u * Math.PI * 2) * (1 - u) - 0.12 * ring(R - LET + 0.25, 2.2, 6) * (R > LET - 0.25 ? 1 : 0));
    return out;
  }
  const tape = new Tape(T0, BALL), p = vec(0, 0, 0), q = vec(0, 0, 0);
  while (tape.t < GO) {
    float(tape.t, p);
    tape.add(p.add(q.set(0, BALL - 0.86, 0).applyQuaternion(spin)), undefined, 0);
  }

  // ---------- its way round the field ----------
  const last = tape.p.length, start = vec(tape.p[last - 3], tape.p[last - 2], tape.p[last - 1]), down = L(0, 0, 1).sub(L(0, 0, 0)), BEND = 3.8, under = DEEP + BEND + 0.3;
  const pts = [start, start.clone().addScaledVector(down, 0.45).add(vec(0, -0.03, 0)), start.clone().addScaledVector(down, 1.2).add(vec(0, -0.32, 0)), L(EDGE, 8.4, -11.4), L(EDGE, 5, -8.6), L(EDGE, 2.2, -6), L(EDGE, 0.75, -3.4), L(EDGE, BALL, -1.4)];
  for (let z = 1; z < DEEP - 0.5; z += 3) pts.push(L(EDGE, BALL, z));
  for (let i = 0; i <= 5; i++) {
    const a = (i / 5) * (Math.PI / 2);
    pts.push(L(EDGE + BEND * (1 - Math.cos(a)), BALL, under - BEND + BEND * Math.sin(a)));
  }
  const CLIMB = WIDE + 1.5, TOP = 8.2;
  for (let x = EDGE + BEND + 3.5; x < CLIMB; x += 4) pts.push(L(x, BALL, under));
  pts.push(L(CLIMB, BALL + 0.1, under), L(CLIMB + 3, 1.5, under), L(CLIMB + 5.4, 3.4, under), L(CLIMB + 7.6, 5.4, under), L(CLIMB + 9.4, TOP + 0.35, under), L(CLIMB + 10.8, TOP + 0.6, under));
  const way = track(pts, { t0: GO, v0: 4.4, g: 34, drag: 0.00035, bank: 0, slowest: 6 });
  /** Turns a place in the world back into one on the field. */
  const local = (w: THREE.Vector3) => (tall ? { x: corner.z - w.z, z: w.x - corner.x } : { x: w.x - corner.x, z: w.z - corner.z });
  let from = 0;
  while (way.P[from].distanceTo(start) < 1.15) from++;
  railway(way, ground, { from, every: 4, ground: () => 0, pick: (w) => w.y > 1 });
  while (tape.t < way.end) tape.add(way.pos(tape.t, p));
  const LAND = way.when((w) => local(w).z > -1.6 && w.y < 0.62);

  // Into the cup at the end of the line, like a full stop.
  const right = L(1, 0, 0).sub(L(0, 0, 0)), v = way.T[way.n].clone().multiplyScalar(way.v[way.n]), rest = way.P[way.n].clone(), goal = rest.clone().addScaledVector(right, way.v[way.n] * 0.27).setY(rest.y - 0.62), stand = group(ground, goal.x, 0, goal.z);
  stand.rotation.y = turned;
  const cup = makeCup(stand, vec(0, goal.y, 0), 0), pour = new Tape(tape.t, BALL);
  // The cup catches along x, so on a phone the throw is worked out there and then turned.
  const flat = vec(0, rest.y, 0), CUPPED = intoCup(pour, flat.setX(-way.v[way.n] * 0.27), vec(way.v[way.n], v.y, 0), vec(0, goal.y, 0));
  for (let i = 0; i < pour.p.length; i += 3) tape.add(goal.clone().setY(pour.p[i + 1]).addScaledVector(right, pour.p[i]));

  // ---------- the dominoes ----------
  const hits = Array.from({ length: deep }, (_, r) => way.when((w) => w.y < 0.62 && local(w).z >= (r + 0.5) * ROW - 0.15)), pace = way.v[Math.round(way.n * 0.4)], BEAT = STEP / (pace * 1.06), chain = topple({ h: TILE.h, t: TILE.t, s: STEP });
  const geo = new RoundedBoxGeometry(TILE.t, TILE.h, TILE.w, 1, 0.03).translate(0, TILE.h / 2, 0), backs = new Float32Array(geo.attributes.position.count), glows = new THREE.InstancedBufferAttribute(new Float32Array(many), 1);
  for (let i = 0; i < backs.length; i++) backs[i] = geo.attributes.normal.getX(i) < -0.8 ? 1 : 0;
  geo.setAttribute("aBack", new THREE.BufferAttribute(backs, 1));
  geo.setAttribute("aGlow", glows);
  const front = colour("cream"), skin = lacquer("cream", { color: "#fff", roughness: 0.42, clearcoat: 0 }, {
    glow: "each",
    key: "field",
    hook(s) {
      s.uniforms.uFace = { value: front };
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aBack;uniform vec3 uFace;").replace("#include <color_vertex>", "#include <color_vertex>\nvColor.rgb=mix(uFace,vColor.rgb,aBack);");
    },
  });
  const tiles = new THREE.InstancedMesh(geo, skin, many), M = tiles.instanceMatrix.array as Float32Array, rand = rng(8), ink = colour("ink"), tints = INKS.map(colour), wait = new Float32Array(many);
  tiles.castShadow = tiles.receiveShadow = true;
  tiles.frustumCulled = false;
  field.add(tiles);
  // They come up out of the floor while the umbrella is on its way.
  const UP = T0 + 0.75, SPREAD = 1.25;
  for (let r = 0, i = 0; r < deep; r++)
    for (let k = 0; k < cols; k++, i++) {
      tiles.setColorAt(i, paint[i] < 0 ? ink : tints[paint[i]]);
      wait[i] = UP + SPREAD * (k / cols) * 0.8 + 0.2 * SPREAD * (r / deep) + rand() * 0.16;
      M[i * 16 + 10] = M[i * 16 + 15] = 1;
      M[i * 16 + 14] = (r + 0.5) * ROW;
    }
  const FELL = hits[deep - 1] + BEAT * cols, HALF = TILE.t / 2;
  let was = -1;
  function lay(R: number) {
    // Nothing to do while all of them stand, or all of them lie.
    const now = R < UP ? 0 : R > UP + SPREAD + 0.8 && R < hits[0] ? 1 : R > FELL + BEAT * 16 ? 2 : -1;
    if (now >= 0 && now === was) return;
    was = now;
    for (let r = 0, i = 0; r < deep; r++) {
      const w = (R - hits[r]) / BEAT;
      for (let k = 0; k < cols; k++, i++) {
        const a = chain.phi(cols - 1 - k, w - k), u = clamp((R - wait[i]) / 0.42), y = -(TILE.h + 0.2) * (1 - u) ** 2 * (1 - 1.4 * u), c = Math.cos(a), s = Math.sin(a), o = i * 16;
        M[o] = M[o + 5] = c;
        M[o + 1] = -s;
        M[o + 4] = s;
        M[o + 12] = (k + 1) * STEP + HALF - HALF * c;
        M[o + 13] = y + HALF * s;
        glows.array[i] = paint[i] < 0 ? 0 : 1.25 * clamp((a - 0.2) * 1.4);
      }
    }
    tiles.instanceMatrix.needsUpdate = glows.needsUpdate = true;
  }

  const lit = INKS.map(() => ({ value: 0 }));
  function set(R: number) {
    ground.position.y = -(HIGH + 1) * (1 - step(T0 + 0.15, T0 + 1.5, R));
    float(Math.min(R, LET + 30), kite.position);
    kite.quaternion.copy(spin);
    const over = 1.62 * clamp((R - LET) / (TIP * 1.15)) ** 2, gone = Math.max(0, R - GO - 0.25);
    bowl.quaternion.setFromAxisAngle(axis2, over);
    // Once it is empty the wind takes it.
    kite.position.addScaledVector(down, -9 * gone * gone).add(q.set(0, 7 * gone * gone, 0));
    kite.visible = gone < 1.6;
    lay(R);
    lit.forEach((g, i) => (g.value = 0.9 * step(0, 0.5, R - hits[deep >> 1] - ((i + 0.5) / INKS.length) * cols * BEAT)));
    cup.rock(R - CUPPED);
  }
  // Tips towards the field, however the scene is turned.
  const axis2 = vec(down.z, 0, -down.x);

  // ---------- the camera ----------
  const at = (t: number, x: number, y: number, z: number, height: number, pitch: number, fov: number, yaw: number, room = 0) => {
    const w = L(x, y, z);
    return see(t, [w.x, w.y, w.z], height, pitch, fov, turned + yaw, 0, room);
  };
  const fly = (t: number) => {
    const w = float(t, vec(0, 0, 0)), l = local(w);
    return [l.x, w.y, l.z] as const;
  };
  const a = fly(T0 + FLY * 0.32), b = fly(T0 + FLY * 0.66), k = tall ? 1.55 : 1, full = tall ? WIDE * 2.42 : (WIDE + 28) / 1.72, END = Math.max(tape.t, FELL + 1.1);
  while (tape.t < END) tape.add(vec(tape.p[tape.p.length - 3], tape.p[tape.p.length - 2], tape.p[tape.p.length - 1]));
  const T1 = hits[0], T2 = hits[deep - 1], mid = (f: number) => mix(T2, FELL, f);
  const shots = [
    at(T0 + FLY * 0.32, a[0], a[1] + 2.4, a[2], 25 * k, 0.3, 34, 0),
    at(T0 + FLY * 0.66, b[0] + 4, b[1] - 1, b[2] - 4, 33 * k, 0.44, 34, 0.05),
    at(LET + 0.1, 5, 6.5, -9, 27 * k, 0.4, 34, 0.35),
    at(LAND, 4.5, 1.5, 0, 17 * k, 0.36, 34, 0.75),
    at(T2 - 0.1, 7, 1.2, DEEP - 5, 15 * k, 0.34, 34, 0.85),
    at(mid(0.2), WIDE * 0.24, 1, DEEP - 6, 21 * k, 0.36, 34, 0.75),
    at(mid(0.5), WIDE * 0.42, 0, DEEP * 0.6, full * 0.55, 0.72, 32, 0.4),
    at(mid(0.88), WIDE * 0.5, 0, DEEP * 0.52, full * 0.93, 1.18, 30, 0.06),
    at(END - 0.4, WIDE * 0.5 + (tall ? 1 : 7.4), 0, DEEP * 0.5 + (tall ? 5.5 : 4.5), full, 1.3, 30, 0, 0.2),
    at(END, WIDE * 0.5 + (tall ? 1 : 7.4), 0, DEEP * 0.5 + (tall ? 5.5 : 4.5), full, 1.3, 30, 0, 0.2),
  ];

  return {
    root, set, tape, seen, shots, goal, place: L, turned, home: { ...local(goal), y: goal.y },
    // One note for every column of the field.
    score: [[hits[0], "steel", 0.6], ...row(cols, hits[deep >> 1], BEAT, "wood", 0.2), [CUPPED, "cup"]],
    landed: L(EDGE, 0, -1.6),
    tip: (x) => cup.tip(x),
    tipping: (R) => (R > T0 ? 1 : 0),
    events: { START: T0, LAND, SHOW: FELL + 0.2, CLEAR: LET + 0.2, LET, T1, T2, FELL, CUPPED, END },
    lamps: lit.map((g, i) => {
      const w = L(((tall ? (i % 3) + 0.5 : i + 0.5) / (tall ? 3 : 6)) * WIDE, 0, tall && i < 3 ? -2 : DEEP + 2);
      return { x: w.x, y: 0, z: w.z, colour: tints[i], glow: g };
    }),
    dispose() {
      root.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        if (!isShared(o.material)) o.material.dispose();
      });
    },
  };
}
