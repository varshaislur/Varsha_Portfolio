import * as THREE from "three";
import { BALL, type Mirrored } from "./ball";
import type { Chapter } from "./chapter";
import { clamp, G, lin, mix, ring, rng, step } from "./maths";
import { bar, block, box, chrome, dominoes, group, near, outline, paint, put, railSteel, railway, rod, shapesWhere, solid, vec, type Domino } from "./parts";
import { colour, dress, lacquer, type Colour, type Finish } from "./set";
import { key, see } from "./shots";
import { Dial, Tape } from "./tape";
import { topple } from "./topple";
import { track, type Track } from "./track";

/** Height of the table the name stands on. */
export const TABLE = 12;
/** Where the first run ends: the ball waits here in a small tipping cup. The same place in both layouts. */
export const CUP = vec(20.2, TABLE + 1.55, 1.75);
/** Pull of gravity, in letters-are-toys units, and what is left of it for something that rolls. */
export { G };
export const ROLL = (G * 5) / 7;
const LANE = 1.72; // the ball runs in front of the letters, whose faces are at z = 1
const PUSH = 0.75; // seconds before the first domino goes

/**
 * Six machines that spell VARSHA. `tall` stacks them as VAR over SHA for a phone.
 * Every letter is modelled from its own bottom left corner, 8 high and 2 deep.
 */
export function buildName(tall: boolean): Chapter & { wait: THREE.Vector3; first: THREE.Vector3 } {
  const root = new THREE.Group(), seen: Mirrored[] = [], rand = rng(4), dt = Tape.dt;
  const own: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (own.push(x), x);

  // ---------- where each letter stands ----------
  const X0 = CUP.x - 39.35, RAISE = 9.25;
  const at = tall
    ? [[X0 + 19.4, RAISE], [X0 + 26.15, RAISE], [X0 + 32.8, RAISE], [X0 + 19.35, 0], [X0 + 25.05, 0], [X0 + 31.95, 0]]
    : [[X0, 0], [X0 + 6.75, 0], [X0 + 13.4, 0], [X0 + 19.35, 0], [X0 + 25.05, 0], [X0 + 31.95, 0]];
  const letters = at.map(([x, y]) => group(root, x, TABLE + y, 0));
  const inks: Colour[] = ["red", "butter", "cobalt", "pink", "orange", "mint"];
  const glows = inks.map(() => ({ value: 0 }));
  const body = (i: number, o: THREE.MeshPhysicalMaterialParameters = {}, more: Finish = {}) => keep(lacquer(inks[i], o, { glow: glows[i], ...more }));
  const there = (i: number, x: number, y: number, z = 0) => vec(at[i][0] + x, TABLE + at[i][1] + y, z);

  if (tall) {
    // The shelf runs off to the left, so the dominoes have somewhere to come from.
    const right = X0 + 39.1, left = right - 70;
    put(block(right - left, 0.55, 4.2, 0.16), paint("cream"), root, (left + right) / 2, TABLE + RAISE - 0.275, 0.45);
    for (const x of [right - 0.5, X0 + 18.6]) put(rod(0.17, RAISE - 0.5), chrome, root, x, TABLE + (RAISE - 0.5) / 2, -1.35);
  }

  // ---------- V: a funnel of balls behind a catch ----------
  const vee = letters[0], mV = body(0);
  put(solid(outline([[0, 8], [1.85, 8], [3.2, 2.95], [4.55, 8], [6.4, 8], [4.2, 0], [2.2, 0]], 0.3), -1, 1), mV, vee);
  const lean = Math.atan2(1.35, 5.05);
  for (const s of [-1, 1]) seen.push(box(vee, 3.2 + s * 1.62, 4, 0, 1.8, 8.2, 2, mV.color, -s * 0.262, glows[0]));
  const seat = vec(3.2, 2.95 + BALL / Math.sin(lean), 0.32); // where the steel ball waits
  const flap = group(vee, 3.2, seat.y - 0.62, 1.02);
  put(block(1.3, 0.4, 0.13, 0.05), paint("ink"), flap, 0, 0.2, 0);
  const pull = put(rod(0.06, seat.y - 0.95), chrome, vee, 3.2, (seat.y - 0.95) / 2 + 0.25, 1.14);
  const pedal = group(vee, 3.75, 0.34, 2.05);
  put(block(2.1, 0.16, 1.25, 0.07), paint("ink"), pedal, -0.95, 0, 0);
  put(rod(0.13, 1.5), chrome, vee, 3.75, 0.3, 2.05).rotation.x = Math.PI / 2;

  // ---------- A: a seesaw ----------
  const LEG: [number, number][] = [[0, 0], [1.85, 0], [3.2, 5.05], [4.55, 0], [6.4, 0], [4.2, 8], [2.2, 8]];
  const ay = letters[1], mA = body(1), L = 2.95, TILT = 0.17, PIVOT = vec(3.2, 2.5, LANE);
  put(solid(outline(LEG, 0.3), -1, 1), mA, ay);
  put(block(3.4, 0.95, 1.5), mA, ay, 3.2, 2.05, -0.05);
  for (const s of [-1, 1]) seen.push(box(ay, 3.2 + s * 1.62, 4, 0, 1.8, 8.2, 2, mA.color, s * 0.262, glows[1]));
  put(rod(0.2, 1.9), chrome, ay, 3.2, 2.5, 1.55).rotation.x = Math.PI / 2;
  const plank = group(ay, PIVOT.x, PIVOT.y, LANE);
  put(block(L * 2, 0.24, 1.16, 0.08), paint("ink"), plank);
  for (const z of [-0.54, 0.54]) put(block(L * 2, 0.26, 0.09, 0.04), paint("ink"), plank, 0, 0.2, z);
  put(rod(0.3, 0.1), paint("cream"), plank, 0, 0, 0.63).rotation.x = Math.PI / 2;
  seen.push(box(plank, 0, 0, 0, L * 2, 0.26, 1.2, colour("ink")));

  // ---------- R: a channel with a spring at the bottom ----------
  const are = letters[2], mR = body(2), run: THREE.Vector2[] = [];
  const P2 = (x: number, y: number) => run.push(new THREE.Vector2(x, y));
  const arc = (cx: number, cy: number, r: number, a: number, b: number, n = 22) => {
    for (let i = 0; i <= n; i++) P2(cx + r * Math.cos(mix(a, b, i / n)), cy + r * Math.sin(mix(a, b, i / n)));
  };
  P2(0.85, 0.2);
  P2(0.85, 1.4);
  arc(1.75, 6.25, 0.9, Math.PI, Math.PI / 2);
  arc(3.05, 5.68, 1.47, Math.PI / 2, -Math.PI / 2, 40);
  arc(2.8, 3.71, 0.5, Math.PI / 2, Math.PI / 2 + (130 * Math.PI) / 180, 16);
  P2(4.45, 1.21);
  P2(4.85, 0.98);
  P2(5.3, 0.93);
  P2(6.2, 0.93);
  const foot = [new THREE.Vector2(2.48, 3.33), new THREE.Vector2(5.1, 0.2)], bowl = run.filter((p) => p.y > 3.8 && p.x > 0.86);
  const inR = (x: number, y: number) => {
    const post = Math.max(Math.abs(x - 0.85) - 0.85, Math.abs(y - 4) - 4);
    return -Math.max(Math.min(post, near(bowl, x, y) - 0.85, near(foot, x, y) - 0.85), -y);
  };
  const channel = (x: number, y: number) => near(run, x, y) - 0.585;
  put(solid(shapesWhere(inR, -0.3, -0.3, 6.6, 8.3), -1, 0.08, 0.05), mR, are);
  put(solid(shapesWhere((x, y) => Math.min(inR(x, y), channel(x, y)), -0.3, -0.3, 6.6, 8.3), 0, 1, 0.09), mR, are);
  const lining = keep(lacquer("cream", { roughness: 0.5 }, { glow: glows[2] }));
  put(solid(shapesWhere((x, y) => Math.min(inR(x, y) - 0.12, 0.62 - near(run, x, y)), -0.3, -0.3, 6.6, 8.3), 0, 0.12, 0.02), lining, are);
  seen.push(box(are, 0.85, 4, -0.3, 1.7, 8, 1.4, mR.color, 0, glows[2]), box(are, 3, 7.2, -0.3, 2.6, 1.6, 1.4, mR.color, 0, glows[2]), box(are, 3.7, 1.9, -0.3, 1.5, 4.2, 1.4, mR.color, 0.69, glows[2]), box(are, 4.6, 5.7, -0.3, 1.4, 2.8, 1.4, mR.color, 0, glows[2]));
  const Rz = 0.6, coil: THREE.Vector3[] = [];
  for (let i = 0; i <= 90; i++) coil.push(vec(0.36 * Math.cos(i * 0.42), i / 90, 0.36 * Math.sin(i * 0.42)));
  const spring = put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 220, 0.055, 7), chrome, are, 0.85, 0.14, Rz);
  const head = put(rod(0.5, 0.16), paint("red"), are, 0.85, 1, Rz);

  // ---------- S: soft, and it swallows ----------
  const ess = letters[3], line = new THREE.CatmullRomCurve3(
    [[0.12, 1.0, 0.5], [0.95, 0.93, 0.32], [2.2, 0.88, 0.1], [3.6, 1.08, 0], [4.5, 1.98, 0], [4.35, 3.22, 0], [3.2, 3.98, 0], [1.9, 4.55, 0], [0.98, 5.5, 0.05], [1.2, 6.72, 0.25], [2.4, 7.26, 0.6], [3.75, 7.18, 1.05], [4.75, 6.98, 1.5], [5.25, 6.9, 1.68]].map((p) => vec(p[0], p[1], p[2])),
    false,
    "centripetal",
  );
  const S = line.getLength(), GIRTH = 0.86, gulp = { value: new THREE.Vector4(-9, 0, 0, 0) }; // where the lump is, its size, and how much the whole letter sways
  const softness = `attribute vec4 aAlong;attribute vec3 aRound;uniform vec4 uGulp;
    float girth(float s){float d=(s-uGulp.x)/.82,e=(s-uGulp.x-uGulp.w*1.5)/.7;return 1.+uGulp.y*(.46*exp(-d*d)-.1*exp(-e*e));}
    vec3 soft(vec3 c,vec3 r,float s){return c+r*${GIRTH}*girth(s)+vec3(uGulp.z*sin(c.y*.55)*c.y*.12,0.,0.);}\n`;
  const softly = (s: { vertexShader: string; uniforms: Record<string, THREE.IUniform> }) => {
    s.uniforms.uGulp = gulp;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\n${softness}`)
      .replace("#include <beginnormal_vertex>", "float gs=(girth(aAlong.w+.05)-girth(aAlong.w-.05))*10.*.86;vec3 objectNormal=normalize(normal-aRound*gs*sign(dot(normal,position-aAlong.xyz)));")
      .replace("#include <begin_vertex>", "vec3 transformed=soft(aAlong.xyz,position-aAlong.xyz,aAlong.w);");
  };
  const mS = body(3, { side: THREE.DoubleSide, roughness: 0.36 }, {
    key: "soft",
    hook: (s) => {
      softly(s);
      s.fragmentShader = s.fragmentShader.replace("#include <color_fragment>", "if(!gl_FrontFacing)diffuseColor.rgb*=vec3(.5,.2,.3);");
    },
  });
  const sGeo = new THREE.BufferGeometry(), RINGS = 170, SIDES = 36;
  {
    const frames = line.computeFrenetFrames(RINGS), pos: number[] = [], nor: number[] = [], along: number[] = [], round: number[] = [], idx: number[] = [];
    // The mouths curl over into lips, so the profile is a little longer than the tube.
    const lips = [[0.8, 0.02], [0.84, -0.1], [0.94, -0.17], [1.06, -0.13], [1.1, 0.0], [1.05, 0.13]], rows: [number, number, number][] = [];
    lips.forEach(([r, o]) => rows.push([0, r, o]));
    for (let i = 1; i < RINGS; i++) rows.push([i / RINGS, 1, 0]);
    [...lips].reverse().forEach(([r, o]) => rows.push([1, r, -o]));
    const c = new THREE.Vector3(), d = new THREE.Vector3(), t = new THREE.Vector3();
    rows.forEach(([u, r, o], i) => {
      const f = Math.round(u * RINGS);
      line.getPointAt(u, c);
      t.copy(frames.tangents[f]);
      const a = rows[Math.max(0, i - 1)], b = rows[Math.min(rows.length - 1, i + 1)], ds = (b[0] - a[0]) * S + (b[2] - a[2]), dr = (b[1] - a[1]) * GIRTH, l = Math.hypot(ds, dr) || 1;
      for (let k = 0; k <= SIDES; k++) {
        const w = (k / SIDES) * Math.PI * 2;
        d.copy(frames.normals[f]).multiplyScalar(Math.cos(w)).addScaledVector(frames.binormals[f], Math.sin(w));
        // `position` holds the centre plus a unit spoke; the shader gives it its girth.
        pos.push(c.x + t.x * o + d.x * r, c.y + t.y * o + d.y * r, c.z + t.z * o + d.z * r);
        nor.push((d.x * ds - t.x * dr) / l, (d.y * ds - t.y * dr) / l, (d.z * ds - t.z * dr) / l);
        along.push(c.x + t.x * o, c.y + t.y * o, c.z + t.z * o, u * S);
        round.push(t.x, t.y, t.z);
        if (i && k) {
          const q = i * (SIDES + 1) + k;
          idx.push(q - 1, q - SIDES - 2, q, q, q - SIDES - 2, q - SIDES - 1);
        }
      }
    });
    sGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    sGeo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    sGeo.setAttribute("aAlong", new THREE.Float32BufferAttribute(along, 4));
    sGeo.setAttribute("aRound", new THREE.Float32BufferAttribute(round, 3));
    sGeo.setIndex(idx);
  }
  const soft = put(sGeo, mS, ess);
  soft.customDepthMaterial = keep(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }));
  soft.customDepthMaterial.onBeforeCompile = softly;
  soft.frustumCulled = false;
  for (const [x, y, w, h, z] of [[2.4, 0.9, 4.2, 1.6, 0.1], [4.4, 2.6, 1.6, 2.4, 0], [2.7, 4.2, 3.4, 1.6, 0], [1, 5.8, 1.6, 2.4, 0.1], [3, 7.2, 3.6, 1.6, 0.7]]) seen.push(box(ess, x, y, z, w, h, 1.6, mS.color, 0, glows[3]));

  // ---------- H: a bridge ----------
  const aitch = letters[4], mH = body(4), DECK = 3.35;
  for (const x of [0.85, 5.75]) {
    put(block(1.7, 8, 2, 0.24), mH, aitch, x, 4, 0);
    seen.push(box(aitch, x, 4, 0, 1.7, 8, 2, mH.color, 0, glows[4]));
  }
  put(block(3.6, 1, 1.5), mH, aitch, 3.3, DECK - 0.8, -0.05);
  put(block(7.1, 0.3, 3.3, 0.1), paint("cream"), aitch, 3.4, DECK - 0.15, 0.68);
  put(block(7.1, 0.22, 0.12, 0.05), paint("cream"), aitch, 3.4, DECK + 0.08, 2.27);
  seen.push(box(aitch, 3.4, DECK - 0.15, 0.68, 7.1, 0.3, 3.3, colour("cream")));
  const bridge = topple({ h: 1.55, t: 0.17, s: 0.43, rows: 7 }), tiles: Domino[] = [], GATE = 1.72;
  let paddleAt = 0; // set once the ball's run is known
  for (let i = 0; i < 7; i++) tiles.push({ x: 2.12 + i * 0.43, y: DECK, z: -0.05, heading: 0, colour: colour(i % 2 ? "cream" : "red"), lean: (R) => bridge.phi(6 - i, (R - paddleAt - 0.05) / 0.062 - i) });
  const row = dominoes(tiles, { h: 1.55, w: 1.35, t: 0.17 }, aitch, 1);
  const axle = group(aitch, GATE, DECK + 1.72, 0);
  bar(vec(0, 0, -0.2), vec(0, 0, 2.2), 0.075, chrome, axle);
  put(block(0.13, 0.95, 0.85, 0.05), paint("gold"), axle, 0, -0.5, LANE);
  put(block(0.13, 0.62, 0.5, 0.05), paint("gold"), axle, 0.09, -0.36, 0.05);
  put(block(0.26, 0.42, 0.24, 0.07), chrome, aitch, GATE, DECK + 1.72, 1.02);

  // ---------- A: a tent with a bell ----------
  const last = letters[5], mE = body(5), SHELF = [0.75, 2.2, 6.75, 1.62], HANG = vec(3.2, 5.95, LANE); // shelf runs from (x, y) to (x, y)
  put(solid(outline(LEG, 0.3), -1, 1), mE, last);
  put(block(3.4, 0.9, 1.5), mE, last, 3.2, 1.75, -0.05);
  for (const s of [-1, 1]) seen.push(box(last, 3.2 + s * 1.62, 4, 0, 1.8, 8.2, 2, mE.color, s * 0.262, glows[5]));
  const slope = Math.atan2(SHELF[3] - SHELF[1], SHELF[2] - SHELF[0]), shelf = group(last, (SHELF[0] + SHELF[2]) / 2, (SHELF[1] + SHELF[3]) / 2, LANE);
  shelf.rotation.z = slope;
  const sl = Math.hypot(SHELF[2] - SHELF[0], SHELF[3] - SHELF[1]);
  put(block(sl, 0.24, 1.2, 0.08), paint("cream"), shelf, 0, -0.12, 0);
  put(block(sl, 0.24, 0.1, 0.04), paint("cream"), shelf, 0, 0.08, 0.56);
  seen.push(box(shelf, 0, -0.12, 0, sl, 0.24, 1.2, colour("cream")));
  bar(vec(3.2, HANG.y + 0.42, 0.7), vec(3.2, HANG.y + 0.42, LANE + 0.1), 0.09, chrome, last);
  const bell = group(last, HANG.x, HANG.y + 0.42, HANG.z), brass = keep(lacquer("gold", { roughness: 0.2, metalness: 0.35, side: THREE.DoubleSide }, { glow: { value: 0 } }));
  const bellGlow = { value: 0 };
  dress(brass, { glow: bellGlow, key: "bell" });
  put(new THREE.LatheGeometry([[0, 0], [0.3, -0.03], [0.5, -0.2], [0.58, -0.6], [0.66, -1.05], [0.82, -1.42], [1.02, -1.66], [1.06, -1.74], [1.0, -1.78], [0.94, -1.7]].map((p) => new THREE.Vector2(p[0], p[1] - 0.12)), 48), brass, bell);
  bar(vec(0, 0.05, 0), vec(0, -1.5, 0), 0.05, chrome, bell);
  put(new THREE.SphereGeometry(0.2, 24, 16), paint("red"), bell, 0, -1.72, 0);
  put(new THREE.TorusGeometry(0.13, 0.05, 10, 24), chrome, bell, 0, 0, 0).rotation.y = Math.PI / 2;
  seen.push(box(bell, 0, -1.1, 0, 1.5, 1.5, 1.5, colour("gold"), 0, bellGlow));

  // ---------- the cup ----------
  const cup = makeCup(root, CUP, TABLE);
  seen.push(box(cup.bowl, 0, -0.45, 0, 1.5, 0.8, 1.5, colour("red")));

  // ---------- dominoes that set it off ----------
  const D = { h: 1.7, w: 0.86, t: 0.23 }, GAP = 0.8, end = there(0, pedal.position.x - 1.95 - D.h * 0.62, 0, 2.05), tableY = end.y;
  const curl = new THREE.CatmullRomCurve3(
    (tall ? [[-19, 0], [-15, 0], [-11, 0], [-7, 0], [-3.5, 0], [0, 0]] : [[-13.4, 11.2], [-15.8, 8.8], [-15.4, 5.6], [-12.4, 3.4], [-8.4, 2.2], [-4.2, 0.5], [0, 0]]).map(([x, z]) => vec(end.x + x, 0, end.z + z)),
    false,
    "centripetal",
  );
  const count = Math.round(curl.getLength() / GAP), spots = curl.getSpacedPoints(count), fall = topple({ h: D.h, t: D.t, s: GAP });
  const hot = colour("red"), warm = colour("orange"), gold = colour("butter"), times: number[] = [];
  let clock = PUSH;
  const starts = spots.map((_, i) => {
    const gap = GAP / mix(9, 21, step(0, 12, i));
    times.push(gap);
    const T = clock;
    clock += gap;
    return T;
  });
  const lineTiles: Domino[] = spots.map((p, i) => {
    const a = spots[Math.max(0, i - 1)], b = spots[Math.min(count, i + 1)], u = i / count, left = count - i;
    return {
      x: p.x, y: tableY, z: p.z, heading: Math.atan2(-(b.z - a.z), b.x - a.x),
      lit: i ? undefined : (R) => 0.75 * step(0.05, 0.5, R),
      colour: u < 0.5 ? hot.clone().lerp(warm, u * 2) : warm.clone().lerp(gold, u * 2 - 1),
      lean: (R) => {
        const w = (R - starts[i]) / times[i];
        // The first one is tipped by nobody: it wavers, then goes.
        const waver = i === 0 && w < 1 ? 0.05 * ring(R - 0.15, 1.6, 9) + 0.02 * step(0.1, PUSH, R) : 0;
        return Math.min(left === 0 ? 1.36 : 2, fall.phi(Math.min(9, left), w) + waver * (1 - lin(0, 1, w)));
      },
    };
  });
  const lead = dominoes(lineTiles, D, root);
  const CATCH = clock + 0.12; // the last one lands on the pedal

  // ---------- the run, worked out once ----------
  const tape = new Tape(CATCH, BALL), pos = new THREE.Vector3(), rails: Track[] = [];
  const wait = there(0, seat.x, seat.y, seat.z);
  const ride = (tr: Track, up?: THREE.Vector3) => {
    rails.push(tr);
    tr.boarded(tape.t);
    for (let t = 0; t < tr.end; t += dt) tape.add(tr.pos(t, pos), up);
    return tr.v[tr.n];
  };
  // V to the seesaw. The balls above give it a shove.
  for (let z = 0; z < 0.55; ) {
    const t = tape.t - CATCH;
    z = 1.1 * t + 5 * t * t;
    tape.add(pos.copy(wait).add(vec(0, -z * 0.12, Math.min(z, 0.55))));
  }
  const lip = pos.clone(), tilt = (a: number, s: number) => there(1, PIVOT.x + s * Math.cos(a) - 0.63 * Math.sin(a), PIVOT.y + s * Math.sin(a) + 0.63 * Math.cos(a), LANE);
  const foot1 = tilt(TILT, -L + 0.12), foot0 = tilt(TILT, -L - 0.4);
  const bend = lip.clone().add(vec(1.02, -0.62, LANE - lip.z));
  const chute = track([lip, lip.clone().add(vec(0.05, -0.1, 0.42)), lip.clone().add(vec(0.36, -0.3, 0.86)), bend, bend.clone().lerp(foot0, 0.5).add(vec(0, 0.02, 0)), foot0.clone().add(vec(-0.35, -0.02, 0)), foot1], { g: G, v0: 2.6, drag: 0, bank: 0.15 });
  let v = ride(chute);
  // The seesaw: the ball rolls up it, crosses the middle, and its weight brings the far end down.
  const seesaw = new Dial(tape.t);
  let s = -L + 0.12, a = TILT, w = 0;
  while (s < L - 0.05) {
    v += -ROLL * Math.sin(a) * dt;
    v = Math.max(v, 1.4);
    s += v * dt;
    w += ((-G * s * Math.cos(a)) / 3.4) * dt;
    a += w * dt;
    if (a > TILT) [a, w] = [TILT, 0];
    if (a < -TILT) [a, w] = [-TILT, -w * 0.32];
    seesaw.add(a);
    tape.add(tilt(a, s));
  }
  for (let i = 0; i < 200; i++) {
    w -= 14 * dt;
    a += w * dt;
    if (a < -TILT) [a, w] = [-TILT, -w * 0.32];
    seesaw.add(a);
  }
  // Off the seesaw and on to the spring.
  const REST = 1.05, sit = there(2, 0.85, REST + 0.08 + BALL, Rz), leave = tilt(-TILT, L - 0.05), turn = [leave];
  for (let i = 1; i <= 8; i++) {
    const q = (i / 8) * (Math.PI / 2);
    turn.push(vec(mix(leave.x, sit.x, Math.sin(q)), mix(leave.y, sit.y + 0.62, i / 8), mix(sit.z, leave.z, Math.cos(q))));
  }
  const hop = track([...turn, sit.clone().add(vec(0, 0.3, 0)), sit], { g: G, v0: v, drag: 0 });
  v = ride(hop);
  const squash = new Dial(tape.t), DEEP = 0.62;
  let y = 0;
  const press = (to: number, time: number, ease: (u: number) => number) => {
    const from = y;
    for (let t = 0; t < time; t += dt) {
      y = mix(from, to, ease(Math.min(1, t / time)));
      squash.add(y);
      tape.add(pos.copy(sit).add(vec(0, y, 0)));
    }
  };
  press(-DEEP, 0.13, (u) => 1 - (1 - u) ** 2);
  press(-DEEP - 0.05, 0.1, (u) => u);
  const FIRE = tape.t;
  press(0, 0.05, (u) => u * u);
  for (let i = 0; i < 240; i++) squash.add(0.34 * ring(i * dt, 7, 38));
  // Up the post, round the bowl and down the leg: the ball writes the letter.
  const way = [new THREE.Vector2(0.85, REST + 0.08 + BALL), ...run.slice(2)], cum = [0];
  for (let i = 1; i < way.length; i++) cum.push(cum[i - 1] + way[i].distanceTo(way[i - 1]));
  const R3 = cum[cum.length - 1], turnAt = cum[way.findIndex((p) => p.x < 2.6 && p.y < 4.2 && p.y > 3)], onWay = (q: number) => {
    let i = 1;
    while (i < way.length - 1 && cum[i] < q) i++;
    return way[i - 1].clone().lerp(way[i], clamp((q - cum[i - 1]) / (cum[i] - cum[i - 1])));
  };
  v = 16.8;
  let gone = 0, bumped = false;
  const before = way[0].clone();
  while (gone < R3 - 0.9) {
    gone += v * dt;
    const p = onWay(gone), d = p.clone().sub(before);
    v = Math.sqrt(Math.max(9, v * v - 2 * ROLL * d.y)) * (1 - 0.12 * dt);
    if (!bumped && gone > turnAt) {
      bumped = true;
      v *= 0.62;
    }
    before.copy(p);
    const side = bumped ? -1 : 1;
    tape.add(there(2, p.x, p.y, Rz), vec(d.y * side, -d.x * side, 0).normalize());
  }
  // On a phone the S is on the row below, so the rails take it down behind the letters and round.
  const mouth = there(3, 0.12, 1.0, 0.5);
  if (tall) {
    const from = there(2, before.x, before.y, Rz), low = TABLE;
    ride(track([from, there(2, 5.7, 0.9, 0.5), there(2, 6.7, 0.75, 0.1), there(2, 7.45, 0.35, -0.9), there(2, 7.2, -0.25, -2.1), there(2, 6.0, -0.9, -2.75), vec(at[4][0] + 4, low + 5.7, -2.85), vec(at[4][0], low + 4.1, -2.85), vec(at[3][0] + 2, low + 2.5, -2.85), vec(at[3][0] - 0.4, low + 1.55, -2.7), vec(at[3][0] - 1.75, low + 1.1, -1.7), vec(at[3][0] - 1.95, low + 1.0, -0.55), vec(at[3][0] - 1.15, low + 1.0, 0.42), mouth], { g: G, v0: v * 1.25, drag: 0.006 }));
  } else {
    const from = there(2, before.x, before.y, Rz), far = from.distanceTo(mouth);
    for (let d = v * dt; d < far; d += v * dt) tape.add(pos.copy(from).lerp(mouth, d / far));
  }
  // Swallowed.
  const GULP = tape.t, SWALLOW = 0.85, lump = (t: number) => {
    const u = clamp((t - GULP) / SWALLOW);
    return S * (u + 0.035 * Math.sin(u * Math.PI * 4) * (1 - u * u));
  };
  while (tape.t < GULP + SWALLOW) tape.add(line.getPointAt(clamp(lump(tape.t) / S)).add(ess.position));
  const SPIT = tape.t;
  // Spat out, and on to the bridge.
  const fly = tape.p.length, out = vec(tape.p[fly - 3], tape.p[fly - 2], tape.p[fly - 1]), over = vec(5.1, 1.6, 0.35), floor = there(4, 0, DECK + BALL).y;
  let LAND = 0;
  const p = out.clone();
  while (p.x < there(4, 6.9, 0).x) {
    over.y -= G * dt;
    p.addScaledVector(over, dt);
    p.z = Math.min(p.z, LANE);
    if (p.y < floor) {
      p.y = floor;
      if (!LAND) LAND = tape.t;
      over.y = over.y < -2 ? -over.y * 0.3 : 0;
      over.x = Math.min(over.x * 1.001, 6);
    }
    if (!paddleAt && p.x > there(4, GATE - BALL, 0).x) paddleAt = tape.t;
    tape.add(p, undefined, p.y <= floor + 0.02 ? 1 : 0.4);
  }
  // Past the end of the bridge and into the bell.
  let RING = 0;
  over.y = 0;
  const top = (x: number) => TABLE + at[5][1] + SHELF[1] + ((x - at[5][0] - SHELF[0]) * (SHELF[3] - SHELF[1])) / (SHELF[2] - SHELF[0]) + BALL + 0.02;
  while (p.x < there(5, SHELF[2], 0).x) {
    over.y -= G * dt * (RING ? 1 : 0.35);
    p.addScaledVector(over, dt);
    if (!RING && p.x > there(5, 1.78, 0).x) {
      RING = tape.t;
      over.set(2.7, -1.5, 0);
    }
    const ground = top(p.x);
    if (RING && p.y < ground) {
      p.y = ground;
      over.y = over.y < -2 ? -over.y * 0.28 : 0;
      over.x += ROLL * -Math.sin(slope) * dt * 2.4;
    }
    tape.add(p);
  }
  // Into the cup, which rocks and settles.
  const CUPPED = intoCup(tape, p, over, CUP);
  const END = tape.t;

  // ---------- the balls left in the funnel ----------
  const crowd = settle(rand, seat, lean), many = crowd.r.length;
  const crew = Array.from({ length: many }, (_, i) => put(new THREE.SphereGeometry(crowd.r[i], 40, 28), keep(lacquer((["butter", "cream", "sky", "butter", "pink", "cream", "butter"] as Colour[])[i], {}, { glow: glows[0] })), vee));
  crew.forEach((m, i) => seen.push(box(m, 0, 0, 0, crowd.r[i] * 1.5, crowd.r[i] * 1.5, crowd.r[i] * 1.5, (m.material as THREE.MeshPhysicalMaterial).color, 0, glows[0])));

  // ---------- rails you can see ----------
  put(chute.rail(0.32, 0.47, 0.07, 10), railSteel, root);
  put(chute.rail(-0.32, 0.47, 0.07, 10), railSteel, root);
  for (const u of [0.62]) {
    const q = Math.round(chute.n * u), c = chute.P[q].clone().addScaledVector(chute.N[q], -0.5);
    bar(c, vec(c.x, c.y, 0.9), 0.07, chrome, root);
  }
  for (const side of [0.32, -0.32]) put(hop.rail(side, 0.47, 0.06, 8, 2, 3, Math.round(1.35 / hop.ds)), railSteel, root);
  if (tall) railway(rails[rails.length - 1], root, { ground: () => TABLE, every: 4, pick: (c) => c.y < TABLE + 8 });

  // ---------- lighting up as it is reached ----------
  const reached = [CATCH, chute.end + CATCH + 0.25, FIRE, GULP, LAND, RING];
  const strength = [0.95, 0.8, 1.15, 0.85, 0.9, 0.6];
  const lit = (R: number, T: number) => {
    const u = R - T;
    return u <= 0 ? 0 : (1 - Math.exp(-u * 14)) * (1 + 0.9 * Math.exp(-u * 4.5));
  };

  function set(R: number) {
    lead.set(R);
    const c = R - CATCH, down = step(-0.09, 0.03, c), open = c <= 0 ? 0 : step(0, 0.12, c) * 1.75 + 0.22 * ring(c - 0.1, 9, 30);
    pedal.rotation.z = 0.13 * (1 - down) - 0.02 * down;
    pull.position.y = (seat.y - 0.95) / 2 + 0.25 - 0.2 * down;
    flap.rotation.x = open;
    crew.forEach((m, i) => crowd.at(i, c - 0.12, m.position));
    plank.rotation.z = seesaw.at(R);
    const k = R < squash.start ? 0 : squash.at(R), hgt = REST - 0.08 + k;
    spring.scale.set(1, Math.max(0.15, hgt - 0.14), 1);
    head.position.y = REST + k;
    const inside = R > GULP - 0.06 && R < SPIT + 0.4, grow = Math.min(step(GULP - 0.06, GULP + 0.1, R), 1 - step(SPIT - 0.05, SPIT + 0.25, R));
    gulp.value.set(inside ? lump(R) : -9, inside ? grow : 0, 0.32 * ring(R - SPIT, 4.2, 17) - 0.1 * ring(R - GULP, 5, 15), 1);
    row.set(R);
    const g = R - paddleAt;
    axle.rotation.z = g <= 0 ? 0 : g < 0.13 ? 1.5 * (g / 0.13) : 1.5 * Math.exp(-(g - 0.13) * 3) * Math.cos((g - 0.13) * 11);
    const b = R - RING;
    bell.rotation.z = b <= 0 ? 0 : 0.62 * Math.exp(-b * 1.7) * Math.sin(b * 8.2);
    bellGlow.value = 1.3 * lit(R, RING);
    glows.forEach((u, i) => (u.value = strength[i] * lit(R, reached[i])));
    cup.rock(R - CUPPED);
  }

  // ---------- the camera ----------
  const first = vec(spots[0].x, tableY, spots[0].z), f = first, T = TABLE;
  const shots = tall
    ? [
        see(0, [f.x + 2.2, f.y - 0.5, f.z], 7.5, 0.24, 44, -0.75, 0.8),
        see(0.7, [f.x + 5, f.y - 0.6, f.z], 9.5, 0.24, 44, -0.6, 0.8),
        see(CATCH, [8.4, T + 5.2, 0], 34, 0.1, 37, -0.12),
        see(FIRE, [9.6, T + 4.6, 0], 36, 0.1, 37, -0.08),
        see(GULP - 1, [10, T + 4.6, 0], 37, 0.08, 37, -0.02),
        see(GULP + 0.5, [9, T + 4.6, 0], 37, 0.06, 37, -0.14),
        see(RING, [11.8, T + 4.6, 0], 37, 0.06, 37, -0.08),
        see(CUPPED, [11.4, T + 4.8, 0], 41, 0.07, 37, -0.05),
        see(END, [10.7, T + 4.9, 0], 45.5, 0.08, 37, -0.06),
      ]
    : [
        key(0, [f.x + 3.1, f.y + 1.5, f.z + 3.9], [f.x + 0.5, f.y + 0.75, f.z - 0.4], 40, 1),
        key(0.6, [f.x + 2.7, f.y + 1.75, f.z + 4.8], [f.x + 1.4, f.y + 0.95, f.z - 0.5], 40, 1),
        key(1.75, [-19, T + 6.6, 32], [-6.5, T + 3.9, 0], 36, 0.25),
        key(CATCH + 0.35, [-15, T + 6, 29], [-7.5, T + 4, 0], 35),
        key(FIRE, [-8, T + 5.2, 28], [-4.5, T + 3.9, 0], 35),
        key(GULP, [1, T + 5, 28], [2.6, T + 3.9, 0], 35),
        key(paddleAt, [6, T + 5.2, 28], [7.5, T + 3.9, 0], 35),
        key(RING + 0.3, [8, T + 5.4, 29], [10, T + 3.8, 0], 35),
        key(CUPPED + 0.2, [4, T + 6.4, 34], [7, T + 3.7, 0], 34),
        key(END, [-5, T + 7.2, 43], [0.7, T + 3.1, 0], 33),
      ];

  return {
    root, set, tape, seen, wait, first, shots,
    score: [[CATCH, "steel", 0.5], [FIRE, "thud", 0.6], [GULP, "note"], [SPIT, "cup", 0.7], [LAND, "steel"], [RING, "bell"], [CUPPED, "cup"]],
    tip: cup.tip,
    landed: first,
    events: { START: 0, LAND: -1, SHOW: -1, CLEAR: 0, PUSH, CATCH, FIRE, GULP, SPIT, HIT: LAND, PADDLE: paddleAt, RING, CUPPED, END },
    /** Middle of each letter, for the light they throw on the floor. */
    lamps: at.map(([x], i) => ({ x: x + 3, y: tall && i < 3 ? TABLE + RAISE : TABLE, colour: colour(inks[i]), glow: glows[i], z: 0 })),
    dispose() {
      root.traverse((o) => o instanceof THREE.Mesh && o.geometry.dispose());
      own.forEach((x) => x.dispose());
    },
  };
}

/** The red bowl every stop ends in. */
export function makeBowl(parent: THREE.Object3D, at: THREE.Vector3) {
  const bowl = group(parent, at.x, at.y, at.z), wall = paint("red", { side: THREE.DoubleSide, roughness: 0.34 });
  const line: THREE.Vector2[] = [];
  for (let i = 0; i <= 16; i++) line.push(new THREE.Vector2(0.86 * Math.sin((i / 16) * 1.5), -0.86 * Math.cos((i / 16) * 1.5)));
  for (let i = 0; i <= 6; i++) line.push(new THREE.Vector2(0.91 + 0.055 * Math.cos(Math.PI - (i / 6) * Math.PI), -0.03 + 0.055 * Math.sin((i / 6) * Math.PI)));
  for (let i = 16; i >= 0; i--) line.push(new THREE.Vector2(0.96 * Math.sin((i / 16) * 1.5), -0.96 * Math.cos((i / 16) * 1.5)));
  put(new THREE.LatheGeometry(line, 48), wall, bowl);
  return bowl;
}

/** A bowl on a stand that tips over to let the ball go. */
export function makeCup(parent: THREE.Object3D, at: THREE.Vector3, ground: number) {
  const bowl = makeBowl(parent, at), h = at.y - ground;
  for (const z of [-1.14, 1.14]) {
    put(rod(0.085, h + 0.1), chrome, parent, at.x, ground + h / 2, at.z + z);
    put(new THREE.SphereGeometry(0.15, 20, 14), chrome, parent, at.x, at.y, at.z + z);
    bar(vec(0, 0, z), vec(0, 0, z * 0.83), 0.07, chrome, bowl);
  }
  put(block(1.5, 0.16, 2.8, 0.07), paint("ink"), parent, at.x, ground + 0.08, at.z);
  let rocking = 0;
  return {
    bowl,
    /** Rocks after the ball drops in, `u` seconds ago. */
    rock(u: number) {
      rocking = -0.3 * ring(u, 3.4, 10);
      bowl.rotation.z = rocking;
    },
    tip(a: number) {
      bowl.rotation.z = rocking - a;
    },
  };
}

/** Where a ball lies in a cup. */
export const inCup = (cup: THREE.Vector3) => cup.clone().add(vec(0, BALL - 0.86, 0));

/** Records a ball flying into a cup and rolling to rest there. Returns the moment it lands. */
export function intoCup(tape: Tape, p: THREE.Vector3, v: THREE.Vector3, cup: THREE.Vector3) {
  const rest = inCup(cup), dt = Tape.dt;
  for (let i = 0; i < 240 && p.y > rest.y + 0.08; i++) {
    v.y -= G * dt;
    if ((p.x - rest.x) * v.x > 0) v.x *= 0.9;
    p.addScaledVector(v, dt);
    tape.add(p);
  }
  const T = tape.t, miss = clamp(p.x - rest.x, -0.34, 0.34), high = p.y - rest.y, off = p.z - rest.z;
  for (let t = 0; t < 1.1; t += dt) {
    const roll = Math.exp(-t * 3.4) * (miss * Math.cos(t * 9) + clamp(v.x / 14, -0.3, 0.3) * Math.sin(t * 9));
    tape.add(vec(rest.x + roll, rest.y + roll * roll * 0.7 + high * Math.exp(-t * 26), rest.z + off * Math.exp(-t * 6)));
  }
  return T;
}

/** Lets a handful of balls fall into the funnel and rest on the steel one, then takes that away and records the drop. */
function settle(rand: () => number, seat: THREE.Vector3, lean: number) {
  const r = [0.5, 0.52, 0.47, 0.5, 0.45, 0.52, 0.48], n = r.length, dt = 1 / 240, c = Math.cos(lean), s = Math.sin(lean), y0 = seat.y - BALL / s;
  const x = r.map((_, i) => 3.2 + (i % 2 ? 0.4 : -0.4) + rand() * 0.1), y = r.map((_, i) => seat.y + 1 + i * 0.95), z = r.map(() => (rand() - 0.5) * 0.5), vx = r.map(() => 0), vy = r.map(() => 0);
  const go = (steel: boolean) => {
    const px = x.slice(), py = y.slice();
    for (let i = 0; i < n; i++) {
      vy[i] -= G * dt;
      x[i] += vx[i] * dt;
      y[i] += vy[i] * dt;
    }
    for (let k = 0; k < 14; k++) {
      for (let i = 0; i < n; i++) {
        for (const side of [-1, 1]) {
          const d = (-side * (x[i] - 3.2)) * c + (y[i] - y0) * s - r[i];
          if (d < 0) {
            x[i] -= -side * c * d;
            y[i] -= s * d;
          }
        }
        if (steel) apart(i, seat.x, seat.y, BALL);
        for (let j = 0; j < i; j++) {
          const dx = x[i] - x[j], dy = y[i] - y[j], l = Math.hypot(dx, dy) || 1e-6, o = r[i] + r[j] - l;
          if (o <= 0) continue;
          x[i] += (dx / l) * o * 0.5;
          y[i] += (dy / l) * o * 0.5;
          x[j] -= (dx / l) * o * 0.5;
          y[j] -= (dy / l) * o * 0.5;
        }
      }
    }
    for (let i = 0; i < n; i++) {
      vx[i] = ((x[i] - px[i]) / dt) * 0.995;
      vy[i] = ((y[i] - py[i]) / dt) * 0.995;
      if (Math.hypot(vx[i], vy[i]) < 0.12) vx[i] = vy[i] = 0;
    }
  };
  const apart = (i: number, ox: number, oy: number, or: number) => {
    const dx = x[i] - ox, dy = y[i] - oy, l = Math.hypot(dx, dy) || 1e-6, o = r[i] + or - l;
    if (o > 0) {
      x[i] += (dx / l) * o;
      y[i] += (dy / l) * o;
    }
  };
  for (let i = 0; i < 720; i++) go(true);
  const STEPS = 420, xs = new Float32Array(n * (STEPS + 1)), ys = new Float32Array(n * (STEPS + 1));
  for (let k = 0; k <= STEPS; k++) {
    for (let i = 0; i < n; i++) {
      xs[k * n + i] = x[i];
      ys[k * n + i] = y[i];
    }
    go(false);
  }
  return {
    r,
    at(i: number, t: number, out: THREE.Vector3) {
      const q = Math.min(STEPS - 0.001, Math.max(0, t * 240)), k = Math.floor(q), f = q - k;
      return out.set(mix(xs[k * n + i], xs[(k + 1) * n + i], f), mix(ys[k * n + i], ys[(k + 1) * n + i], f), z[i]);
    },
  };
}
