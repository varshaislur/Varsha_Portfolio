import * as THREE from "three";
import { tools } from "../content";
import { BALL, type Mirrored } from "./ball";
import type { Chapter } from "./chapter";
import { clamp, lin, mix, ring, step } from "./maths";
import { G, inCup, intoCup, makeBowl, ROLL } from "./name";
import { bar, block, box, chrome, group, paint, put, railway, rod, vec, spring } from "./parts";
import { colour, lacquer, steel } from "./set";
import { see } from "./shots";
import { Tape } from "./tape";
import { track } from "./track";
import { lettering, round, widthOf } from "./type";
import { row } from "./score";

const TIP = 0.42; // seconds the cup before takes to let go
const RIDE = 0.59;
const RAD = 2; // of a cradle ball
const HELD = 0.86; // how far out a ball is held, turned from straight down

/** What the cradle hands to the stop after it. */
export interface Tools extends Chapter {
  dir: 1 | -1;
  /** Records the ball being tossed up and struck. Returns where it is, how fast it goes, and when. */
  serve(tape: Tape): { p: THREE.Vector3; v: THREE.Vector3; t: number };
}

/** A ball swinging on strings, let go at an angle of 1: how far it still is from the middle, `u` seconds later. */
function pendulum(length: number, amplitude: number) {
  const dt = 1 / 480, table: number[] = [];
  let a = amplitude, v = 0;
  while (a > 0) {
    table.push(a / amplitude);
    v += (-G / length) * Math.sin(a) * dt;
    a += v * dt;
  }
  table.push(0);
  const quarter = (table.length - 1) * dt;
  /** From the top at u = 0, through the middle at a quarter, to the other side at a half, and so on. */
  const swing = (u: number) => {
    const n = Math.floor(u / quarter), k = u - n * quarter, down = n % 2 === 0, x = (down ? k : quarter - k) / dt, i = Math.min(table.length - 2, Math.floor(x));
    return (table[i] + (table[i + 1] - table[i]) * (x - i)) * (n % 4 === 0 || n % 4 === 3 ? 1 : -1);
  };
  return { quarter, swing, speed: -v * length };
}

/** A funnel swallows the ball. It lets go of the first ball of a cradle, and the last one swings up and is held. */
export function buildTools(tall: boolean, before: Chapter): Tools {
  const root = new THREE.Group(), seen: Mirrored[] = [], own: { dispose(): void }[] = [], T0 = before.events.END;
  const keep = <T extends { dispose(): void }>(x: T) => (own.push(x), x);
  // Everything is placed by how far along the run it is. A phone runs to the left, because its cup stands left of the letters.
  const dir: 1 | -1 = tall ? -1 : 1, cup0 = (before as Chapter & { goal: THREE.Vector3 }).goal;
  const W = (f: number, y: number, z: number) => vec(cup0.x + dir * f, y, cup0.z + z);

  // ---------- the funnel ----------
  const FX = 7.6, OUT = 3.95, THROAT = 0.62, K = 1.25, TOP = cup0.y - 0.95;
  const wall = (r: number) => TOP - K * (1 / r - 1 / OUT); // height of the inside
  const at = (r: number) => {
    // Where the ball's middle is when it touches the wall at radius r.
    const s = K / (r * r), l = Math.hypot(1, s);
    return { r: r - (s / l) * BALL, y: wall(r) + BALL / l };
  };
  const ENTER = 3.25, FZ = -at(ENTER).r;
  const start = inCup(cup0), lipY = at(ENTER).y;
  const pts = [start, start.clone().add(vec(dir * 0.45, -0.03, 0)), start.clone().add(vec(dir * 1.15, -0.25, 0)), start.clone().add(vec(dir * 2.2, -0.42, 0))];
  for (let i = 1; i <= 6; i++) pts.push(W(mix(2.2, FX, i / 6), mix(start.y - 0.42, lipY, step(0, 1, i / 6)), 0));
  const T1 = T0 + TIP, lead = track(pts, { t0: T1, v0: 4.2, g: 28, slowest: 3.4 });
  let seenFrom = 0;
  while (Math.abs(lead.P[seenFrom].x - cup0.x) < 1.1) seenFrom++;
  let seenTo = lead.n;
  while (Math.abs(lead.P[seenTo].x - cup0.x) > FX - 1.7) seenTo--;
  railway(lead, root, { from: seenFrom, to: seenTo, ground: () => 0, every: 3 });

  const tape = new Tape(T1, BALL), p = vec(0, 0, 0);
  for (let t = T1; t < lead.end; t += Tape.dt) tape.add(lead.pos(t, p));
  const SWIRL = tape.t, centre = W(FX, 0, FZ), turns = 1.9, fade = Math.log(ENTER / (THROAT + 0.05)) / (turns * Math.PI * 2);
  let fast = Math.max(6.5, lead.v[lead.n]);
  const inward = vec(0, 1, 0);
  for (let a = 0, r = ENTER; r > THROAT + 0.05; ) {
    const q = at(r), next = at(r * Math.exp(-fade * 0.01)), long = Math.hypot(q.r * 0.01, next.r - q.r, next.y - q.y) / 0.01;
    a += (fast * Tape.dt) / long;
    r = ENTER * Math.exp(-fade * a);
    const b = at(r);
    fast = Math.min(15, Math.sqrt(fast * fast + 2 * ROLL * 1.7 * Math.max(0, q.y - b.y)) * (1 - 0.05 * Tape.dt));
    p.set(centre.x + dir * b.r * Math.sin(a), b.y, centre.z + b.r * Math.cos(a));
    inward.set(-dir * Math.sin(a), 0.6, -Math.cos(a)).normalize();
    tape.add(p, inward);
  }
  // Down the pipe, on to a chute and along the floor.
  const bottom = wall(THROAT) - 0.75, chuteTop = vec(centre.x, Math.min(p.y - 0.3, bottom + 0.6), centre.z), GULPED = tape.t;
  const drop = p.clone();
  for (let t = 0, v = 5; p.y > chuteTop.y; t += Tape.dt) {
    v += G * Tape.dt;
    p.y -= v * Tape.dt;
    const k = Math.exp(-(drop.y - p.y) * 5);
    p.x = centre.x + (drop.x - centre.x) * k;
    p.z = centre.z + (drop.z - centre.z) * k;
    tape.add(p);
  }

  // ---------- the cradle ----------
  const BASE = tall ? 2.1 : 1.75, Y = BASE + 0.95 + RAD, L = tall ? 8.6 : 7.7, HIGH = Y + L, PITCH = RAD * 2 + 0.012;
  const F0 = 23.4, F5 = F0 + PITCH * 5, CZ = FZ - 6.35, FRAME = 2.75; // along the run: the first ball and the last; then the depth of the cradle
  const swing = pendulum(L, HELD), quarter = swing.quarter;
  // The strike: the last ball meets the tossed one just past the middle.
  const PAST = 0.1, TEE = F5 + Math.sin(PAST) * L + RAD + BALL, teeY = HIGH - Math.cos(PAST) * L + 0.12;
  const goal = W(TEE, 2.75, FZ);
  const bend = 1.15, turnY = Math.max(RIDE + bend, chuteTop.y - 0.25);
  const lane: THREE.Vector3[] = [chuteTop.clone(), vec(chuteTop.x, turnY, chuteTop.z)];
  for (let i = 1; i <= 5; i++) lane.push(vec(chuteTop.x + dir * bend * (1 - Math.cos((i / 5) * (Math.PI / 2))) * 1.3, turnY - (turnY - RIDE) * Math.sin((i / 5) * (Math.PI / 2)), chuteTop.z));
  for (let f = FX + 4; f < TEE - 6; f += 4) lane.push(W(f, RIDE, FZ));
  const rise = goal.y + 0.62;
  for (let i = 0; i <= 8; i++) {
    const u = i / 8, k = u * u * u * (u * (6 * u - 15) + 10);
    lane.push(W(mix(TEE - 5.6, TEE - 0.95, u), mix(RIDE, rise, k), FZ));
  }
  const run = track(lane, { t0: tape.t, v0: 13, g: 26, slowest: 3, finish: 3.4 });
  for (let t = tape.t; t < run.end; t += Tape.dt) tape.add(run.pos(t, p));
  const CUPPED = intoCup(tape, p, run.T[run.n].clone().multiplyScalar(run.v[run.n]), goal);
  const LAND = run.when((q) => q.y < RIDE + 0.1), landed = run.pos(LAND);
  railway(run, root, { from: Math.round(0.9 / run.ds), ground: () => 0, every: 3, pick: (c) => c.y > 0.5 && c.y < 2 && Math.abs(c.x - cup0.x) > TEE - 6 });

  // The funnel itself: painted in a spiral, on three legs.
  const glowF = { value: 0 }, line: THREE.Vector2[] = [];
  for (let i = 0; i <= 44; i++) {
    const r = OUT * Math.pow(THROAT / OUT, i / 44);
    line.push(new THREE.Vector2(r, wall(r)));
  }
  line.push(new THREE.Vector2(THROAT, bottom), new THREE.Vector2(THROAT + 0.1, bottom));
  for (let i = 44; i >= 0; i--) {
    const r = OUT * Math.pow(THROAT / OUT, i / 44);
    line.push(new THREE.Vector2(r + 0.07, wall(r) - 0.13));
  }
  line.push(new THREE.Vector2(OUT + 0.13, TOP - 0.02), new THREE.Vector2(OUT, TOP));
  const dish = keep(
    lacquer("cream", { side: THREE.DoubleSide, roughness: 0.3 }, {
      glow: glowF,
      key: "spiral",
      hook(s) {
        s.uniforms.uOther = { value: colour("pink") };
        s.uniforms.uTurn = { value: dir };
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vIn;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvIn=position;");
        s.fragmentShader = s.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vIn;uniform vec3 uOther;uniform float uTurn;")
          .replace("#include <color_fragment>", "float swirl=sin(atan(vIn.x*uTurn,vIn.z)*5.+log(length(vIn.xz))*7.),edge=fwidth(swirl)*.8+.001;diffuseColor.rgb=mix(diffuseColor.rgb,uOther,smoothstep(-edge,edge,swirl));");
      },
    }),
  );
  put(new THREE.LatheGeometry(line, 96), dish, root, centre.x, 0, centre.z);
  put(new THREE.TorusGeometry(OUT + 0.06, 0.09, 12, 96).rotateX(Math.PI / 2), chrome, root, centre.x, TOP, centre.z);
  for (const a of [0.55, 2.65, 4.7]) {
    const x = centre.x + Math.sin(a) * OUT, z = centre.z + Math.cos(a) * OUT;
    bar(vec(x, TOP, z), vec(centre.x + Math.sin(a) * (OUT + 0.7), 0, centre.z + Math.cos(a) * (OUT + 0.7)), 0.1, chrome, root);
  }
  seen.push(box(root, centre.x, TOP - 0.9, centre.z - 2.6, 5, 1.6, 0.6, colour("cream"), 0, glowF), box(root, centre.x, 0.3, centre.z, 0.1, 0.1, 0.1, colour("cream")));

  // Its base, with the title on the front.
  const LEFT = F0 - 11.4, RIGHT = F5 + 11.2, baseZ = CZ, deep = 9.2;
  const wood = keep(lacquer("cream", { roughness: 0.5 }));
  put(block(RIGHT - LEFT, BASE, deep, 0.22), wood, root, W((LEFT + RIGHT) / 2, 0, 0).x, BASE / 2, cup0.z + baseZ);
  const glowT = { value: 0 }, title = "What I work with", size = 1.2, mid = tall ? TEE - 4.3 - widthOf(title, size) / 2 : F0 + PITCH * 2;
  const plate = put(lettering(title, size, { align: "middle", curve: 8 }), keep(lacquer("red", { roughness: 0.4 }, { glow: glowT })), root, W(mid, 0, 0).x, BASE / 2, cup0.z + baseZ + deep / 2 + 0.012);
  plate.castShadow = false;
    seen.push(box(root, W((LEFT + RIGHT) / 2, 0, 0).x, BASE / 2, cup0.z + baseZ, RIGHT - LEFT, BASE, deep, colour("cream")));

  // The frame.
  for (const s of [-1, 1]) {
    const z = cup0.z + CZ + s * FRAME, a = F0 - 2.9, b = F5 + 2.5, c = 1.3, path = new THREE.CurvePath<THREE.Vector3>(), q = (f: number, y: number) => vec(W(f, 0, 0).x, y, z);
    path.add(new THREE.LineCurve3(q(a, BASE - 0.05), q(a, HIGH - c)));
    path.add(new THREE.QuadraticBezierCurve3(q(a, HIGH - c), q(a, HIGH), q(a + c, HIGH)));
    path.add(new THREE.LineCurve3(q(a + c, HIGH), q(b - c, HIGH)));
    path.add(new THREE.QuadraticBezierCurve3(q(b - c, HIGH), q(b, HIGH), q(b, HIGH - c)));
    path.add(new THREE.LineCurve3(q(b, HIGH - c), q(b, BASE - 0.05)));
    put(new THREE.TubeGeometry(path, 150, 0.2, 14), chrome, root);
    for (const f of [a, b]) put(rod(0.42, 0.12, 0.36), chrome, root, W(f, 0, 0).x, BASE + 0.05, z);
  }

  // The six balls. Each hangs from both rails, so it can only swing along the run.
  const glows = tools.map(() => ({ value: 0 })), string = keep(steel({ roughness: 0.3 })), ballShape = keep(new THREE.SphereGeometry(RAD, 64, 44));
  const balls = tools.map((t, i) => {
    const hang = group(root, W(F0 + PITCH * i, 0, 0).x, HIGH, cup0.z + CZ), body = group(hang, 0, -L, 0);
    const skin = keep(lacquer(t.ball, { roughness: 0.3, clearcoatRoughness: 0.04 }, { glow: glows[i] })), ink = keep(lacquer(t.ink, { roughness: 0.4 }, { glow: glows[i] }));
    const m = put(ballShape, skin, body);
    put(rod(0.2, 0.26, 0.17), chrome, body, 0, RAD + 0.08, 0);
    for (const s of [-1, 1]) bar(vec(0, 0, s * FRAME), vec(0, -L + RAD + 0.18, 0), 0.028, string, hang);
    const fit = t.name.length < 5 ? 1.02 : Math.min(0.8, 3.15 / widthOf(t.name, 1)), word = put(round(lettering(t.name, fit, { align: "middle", curve: 8 }), RAD), ink, body);
    word.castShadow = false;
    word.rotation.order = "ZYX";
    seen.push(box(body, 0, 0, 0, RAD * 1.5, RAD * 1.5, RAD * 1.5, skin.color, 0, glows[i]));
    return { hang, body, m, word };
  });

  // ---------- the two catches ----------
  /** A stand with a claw. `side` is -1 before the cradle and 1 after it. */
  const claw = (side: -1 | 1) => {
    const f = (side < 0 ? F0 : F5) + side * (Math.sin(HELD) * L), y = HIGH - Math.cos(HELD) * L, s = side * dir, foot = f + side * (RAD + 0.75);
    const x = W(foot, 0, 0).x, z = cup0.z + CZ;
    put(rod(0.13, y - BASE), chrome, root, x, (y + BASE) / 2, z);
    put(rod(0.6, 0.16, 0.5), paint("ink"), root, x, BASE + 0.08, z);
    const hinge = group(root, x, y, z);
    put(new THREE.SphereGeometry(0.26, 24, 18), paint("red"), hinge);
    const hand = put(new THREE.TorusGeometry(RAD + 0.14, 0.13, 12, 40, 2.1), paint("ink"), hinge, -s * (RAD + 0.75), 0, 0);
    hand.rotation.z = (s > 0 ? 0 : Math.PI) - 1.05;
    bar(vec(0, 0, 0), vec(-s * 0.62, 0, 0), 0.13, paint("ink"), hinge);
    return { hinge, open: -s * 0.95 };
  };
  const first = claw(-1), last = claw(1);

  // The arm over the rails that opens the first claw.
  const armF = F0 - 8.6, REL = run.when((q) => dir * (q.x - cup0.x) > armF - 0.35 && q.y < 1), armX = W(armF, 0, 0).x;
  const arm = group(root, armX, 0.05, cup0.z + FZ - 0.95);
  put(block(0.16, 1.05, 0.16, 0.05), paint("red"), arm, 0, 0.5, 0);
  put(block(0.2, 0.42, 1.3, 0.07), paint("red"), arm, 0, 0.88, 0.55);

  // The cup that will toss the ball: a bowl on a spring.
  const bowl = makeBowl(root, goal), stem = put(rod(0.12, 1), chrome, root, goal.x, 0, goal.z), coil = put(spring(goal.y - 1.1), chrome, root, goal.x, 0.14, goal.z);
  put(rod(0.95, 0.16, 0.85), paint("ink"), root, goal.x, 0.08, goal.z);

  // ---------- when things happen ----------
  const HIT = REL + 0.03 + quarter, CAUGHT = HIT + quarter * 0.98;
  const END = Math.max(tape.t, CAUGHT + 1.2);
  while (tape.t < END) tape.add(p.copy(inCup(goal)));
  const FREE = END + 0.34, BACK = FREE + quarter, OUT2 = BACK + quarter * 2;
  const theta = (i: number, R: number) => {
    // Angles along the run: below 0 is towards the start.
    if (R < REL + 0.03) return i ? 0 : -HELD;
    if (R < HIT) return i ? 0 : -HELD * swing.swing(R - REL - 0.03);
    const tremble = 0.016 * Math.exp(-(R - HIT) * 1.1) * Math.sin((R - HIT) * 1.75);
    if (R < FREE) return i < 5 ? tremble : R < CAUGHT ? -HELD * swing.swing(quarter + R - HIT) : HELD + 0.02 * ring(R - CAUGHT, 5, 17);
    if (R < BACK) return i < 5 ? 0 : HELD * swing.swing(R - FREE);
    // After that the ends take turns, a little less each time.
    const u = (R - BACK) / (quarter * 2), n = Math.floor(u), k = (u - n) * quarter * 2, out = n % 2 ? 5 : 0, big = HELD * Math.pow(0.93, n + 1) * (n > 0 ? 0.62 : 1);
    if (i !== out) return 0;
    const a = big * Math.abs(swing.swing(quarter + k));
    return out ? a : -a;
  };
  const level = (i: number) => (i === 5 ? HELD : 0);

  let hoverAt = -1, pokeOn = -1, pokeU = 0;
  const lit = (R: number, T: number, k = 1) => {
    const u = R - T;
    return u <= 0 ? 0 : k * (1 - Math.exp(-u * 16)) * (1 + 1.1 * Math.exp(-u * 4));
  };
  /** A push from a visitor: one end of the pack is pulled out and let go. */
  const nudged = (i: number) => {
    if (pokeOn < 0) return 0;
    const from = pokeOn < 3 ? 0 : 4, pull = 0.42, up = 0.36;
    if (pokeU < up) return i === from ? (from ? 1 : -1) * pull * step(0, up, pokeU) : 0;
    const u = (pokeU - up + quarter) / (quarter * 2), n = Math.floor(u), k = (u - n) * quarter * 2, out = n % 2 ? 4 - from : from;
    return i === out ? (out ? 1 : -1) * pull * Math.pow(0.86, n) * Math.abs(swing.swing(quarter + k)) * (1 - lin(4.5, 6.5, pokeU)) : 0;
  };
  function set(R: number) {
    glowT.value = lit(R, HIT, 0.95);
    glowF.value = 0.75 * step(SWIRL - 0.2, SWIRL + 0.9, R);
    balls.forEach((b, i) => {
      const a = theta(i, R) + nudged(i);
      b.hang.rotation.z = dir * a;
      const reached = i ? HIT + i * 0.035 : REL;
      glows[i].value = lit(R, reached, 0.95) + 0.9 * Math.exp(-Math.max(0, R - BACK - (5 - i) * 0.035) * 5) * step(BACK - 0.01, BACK + 0.02, R) + (hoverAt === i ? 0.35 : 0);
      b.word.rotation.z = -dir * level(i) * (R < FREE ? step(HIT, CAUGHT, R) : 1 - step(FREE, FREE + quarter * 1.5, R));
    });
    const k = R - REL, f = clamp(k / 0.16);
    arm.rotation.z = -dir * (k > 0 ? 1.45 * f * (1.6 - 0.6 * f) - 0.25 * Math.max(0, ring(k - 0.16, 9, 16)) : 0);
    first.hinge.rotation.z = first.open * (step(0, 0.12, k) + 0.25 * ring(k - 0.1, 7, 24));
    const c = R - CAUGHT, o = R - FREE;
    last.hinge.rotation.z = last.open * (1 - step(-0.12, 0.04, c) + 0.12 * ring(c - 0.04, 9, 26) + step(0, 0.12, o) + 0.25 * ring(o - 0.1, 7, 24));
    // The cup: sinks under the ball, waits, and tosses it.
    const load = -0.16 * ring(R - CUPPED, 4, 12), ready = -0.42 * step(END + 0.05, END + 0.34, R), throwing = R - TOSS;
    const lift = throwing < 0 ? load + ready + 0.02 * Math.sin(R * 60) * step(OUT2 - 0.5, TOSS, R) * step(0, -0.05, throwing) : tossing(throwing);
    bowl.position.y = goal.y + lift;
    bowl.rotation.z = -dir * 0.22 * ring(R - CUPPED, 3.4, 10);
    const under = goal.y - 0.95 + lift;
    stem.scale.y = under;
    stem.position.y = under / 2;
    coil.scale.y = (under - 0.2) / (goal.y - 1.1);
  }

  // ---------- the serve ----------
  const FLIGHT = 0.36, STRIKE = OUT2 + pastAt(), tee = W(TEE, teeY, CZ), RISE = 0.09, TOSS = STRIKE - FLIGHT - RISE;
  /** When, after leaving the middle, the last ball has gone as far as the tee. */
  function pastAt() {
    const big = HELD * 0.93 * 0.93 * 0.62;
    let u = 0;
    while (big * Math.abs(swing.swing(quarter + u)) < PAST && u < quarter) u += 1 / 960;
    return u;
  }
  const letGo = inCup(goal).add(vec(0, 0.35, 0));
  function tossing(u: number) {
    if (u < RISE) return mix(-0.42, 0.35, (u / RISE) ** 2);
    return 0.35 * Math.exp(-(u - RISE) * 6) * Math.cos((u - RISE) * 22);
  }
  function serve(to: Tape) {
    const rest = inCup(goal), q = rest.clone();
    for (; to.t < TOSS + RISE; ) {
      const R = to.t + Tape.dt;
      q.y = rest.y + (R < TOSS ? -0.42 * step(END + 0.05, END + 0.34, R) + 0.02 * Math.sin(R * 60) * step(OUT2 - 0.5, TOSS, R) * step(0, -0.05, R - TOSS) : tossing(R - TOSS));
      to.add(q, vec(0, 1, 0), 0);
    }
    const T = STRIKE - to.t, v = tee.clone().sub(letGo).divideScalar(T);
    v.y += (G * T) / 2;
    q.copy(letGo);
    while (to.t < STRIKE) {
      v.y -= G * Tape.dt;
      q.addScaledVector(v, Tape.dt);
      to.add(q, vec(0, 1, 0), 0.3);
    }
    return { p: q, v, t: to.t };
  }

  // ---------- the camera ----------
  const X = (f: number) => W(f, 0, 0).x, Z = cup0.z, y = dir;
  const shots = tall
    ? [
        see(T0 + 0.7, [X(4.5), TOP - 1, Z - 1], 24, 0.42, 34, 0),
        see((SWIRL + GULPED) / 2, [X(FX), TOP - 2.2, Z + FZ], 19, 0.62, 34, 0.12 * y),
        see(LAND, [X(FX + 3), 1.4, Z + FZ], 24, 0.4, 34, 0),
        see(REL, [X(F0 - 5), 5, Z + CZ], 36, 0.2, 34, -0.1 * y),
        see(HIT, [X((F0 + F5) / 2 - 1), 4.4, Z + CZ], 50, 0.14, 36, 0.1 * y),
        ...[CUPPED - 0.35, END].map((t, i) => see(t, [X(F0 + 14.4), -7.4 + i * 0.1, Z + CZ], 56 + i * 0.5, 0.17, 38, 0.5 * y)),
      ]
    : [
        see(T0 + 0.6, [X(4), TOP + 0.4, Z - 1], 15, 0.3, 34, -0.08),
        see((SWIRL + GULPED) / 2, [X(FX + 0.6), TOP - 1.5, Z + FZ], 11.5, 0.55, 34, 0.1),
        see(LAND, [X(FX + 4), 2, Z + FZ], 14, 0.3, 34, 0),
        see(REL, [X(F0 - 4), 5, Z + CZ], 18, 0.16, 34, -0.14),
        see(HIT, [X(F0 + 7), 5.6, Z + CZ], 18.5, 0.1, 34, -0.1),
        see(CAUGHT, [X(F5 - 3), 5, Z + CZ], 20.5, 0.1, 32, 0),
        ...[CUPPED - 0.35, END].map((t, i) => see(t, [X((F0 + F5) / 2 + 3.6), 3.45, Z + CZ], 23 + i * 0.15, 0.11, 30, 0)),
      ];

  // Every name faces the camera as it stands in the end.
  const eye = shots[shots.length - 1].pos;
  balls.forEach((b, i) => {
    const x = W(F0 + PITCH * i + (i === 5 ? Math.sin(HELD) * L : 0), 0, 0).x;
    b.word.rotation.y = Math.atan2(eye[0] - x, eye[2] - cup0.z - CZ);
  });

  return {
    root, set, tape, seen, landed, shots, dir, serve,
    score: [[LAND, "thud"], [HIT, "steel"], ...row(6, HIT, 0.035, "note", 0.5), [CAUGHT, "cup", 0.6], [CUPPED, "cup"], [BACK, "steel", 0.7], [TOSS, "thud", 0.4], [STRIKE, "steel"]],
    tipping: (R) => dir * 1.62 * step(T0, T0 + TIP * 1.15, R),
    events: { START: T0, LAND, SHOW: CAUGHT + 0.45, CLEAR: LAND + 1, SWIRL, GULPED, REL, HIT, CAUGHT, CUPPED, END, FREE, BACK, OUT2, TOSS, STRIKE },
    lamps: [
      { x: centre.x, y: 0, z: centre.z, colour: colour("pink"), glow: glowF },
      ...tools.map((t, i) => ({ x: W(F0 + PITCH * i + (i === 5 ? 6.8 : 0), 0, 0).x, y: 0, z: cup0.z + CZ + 5.5, colour: colour(t.ball === "ink" ? "cobalt" : t.ball), glow: glows[i] })),
    ],
    under: {
      points: tools.map((_, i) => W(F0 + PITCH * i + (i === 5 ? Math.sin(HELD) * L : 0), 0, FZ + 1.6)),
      fits: (q) => !tall && Math.min(...q.slice(1).map((a, i) => a.x - q[i].x)) > 128,
    },
    touch: {
      things: balls.map((b) => b.m),
      hover(i) {
        hoverAt = i;
        return false;
      },
      poke(i, u) {
        pokeOn = i;
        pokeU = u;
        if (u < 6.5) return true;
        pokeOn = -1;
        return false;
      },
    },
    dispose() {
      root.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
      own.forEach((x) => x.dispose());
    },
  };
}
