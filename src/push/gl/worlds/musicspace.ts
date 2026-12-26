import * as THREE from "three";
import { clamp, G, lin, mix, ring, step } from "../maths";
import { block, chrome, dominoes, group, paint, put, rod, vec } from "../parts";
import { colour, lacquer, steel, type Colour } from "../set";
import { see } from "../shots";
import { smallFont, widthOf } from "../type";
import { chalk, drop, getUp, many, person, plunge, print, row, workshop, type Scene, type Shop, type World } from "./scene";
import { row as beats, type Hit } from "../score";

const PEOPLE = ["butter", "mint", "cobalt", "lilac"] as const;

/** A vote: an arrow pointing up. */
function arrow(w: Shop, parent: THREE.Object3D, c: Colour, size: number) {
  const s = new THREE.Shape([[0, 0.62], [0.62, 0], [0.26, 0], [0.26, -0.6], [-0.26, -0.6], [-0.26, 0], [-0.62, 0]].map(([x, y]) => new THREE.Vector2(x * size, y * size)));
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.2 * size, bevelThickness: 0.06 * size, bevelSize: 0.06 * size, bevelSegments: 3 }).translate(0, 0, -0.1 * size), glow = { value: 0.5 };
  geo.deleteAttribute("uv");
  return { m: put(geo, w.keep(lacquer(c, { roughness: 0.4, clearcoat: 0.6 }, { glow })), parent), glow };
}

/** Three votes put a song on top. It tips over, its record slides out on to the turntable, and the room lights up. */
function story(tall: boolean): Scene {
  const w = workshop(), { root } = w;
  const LONG = tall ? 7.4 : 8, HIGH = 1.55, DEEP = 6.2, BASE = 0.5, DISC = 2.75;
  const L = tall ? { x: -2.6, z: -7, deck: vec(1.6, 0, 3), crowd: vec(-5.6, 0, 1.4) } : { x: -1.6, z: -2.4, deck: vec(9.2, 0, -1), crowd: vec(-10.6, 0, -0.6) };
  const stack = group(root, L.x, 0, L.z);
  put(block(LONG + 0.5, BASE, DEEP + 0.4, 0.18), paint("ink"), stack, 0, BASE / 2, 0);

  // ---------- the songs, by votes ----------
  const songs = [
    { name: "Song one", votes: 6, c: "butter" }, { name: "Song two", votes: 5, c: "cream" }, { name: "Song three", votes: 4, c: "pink" }, { name: "Song four", votes: 2, c: "sky" },
  ] as const;
  const size = Math.min(0.86, (LONG - 3) / widthOf("Song three", 1, { face: smallFont }));
  const sleeves = songs.map(({ name, votes, c }, i) => {
    const g = group(root), glow = { value: 0.2 }, m = w.keep(lacquer(c, { roughness: 0.45, clearcoat: 0.6 }, { glow }));
    // A sleeve is hollow, so that the record can really come out of its right side.
    for (const s of [-1, 1]) put(block(LONG, 0.5, DEEP, 0.14), m, g, 0, s * (HIGH / 2 - 0.27), 0);
    put(block(LONG, HIGH - 0.06, 0.34, 0.12), m, g, 0, 0, DEEP / 2 - 0.17);
    put(block(LONG, HIGH - 0.06, 0.34, 0.12), m, g, 0, 0, -DEEP / 2 + 0.17);
    put(block(0.34, HIGH - 0.06, DEEP, 0.12), m, g, -LONG / 2 + 0.17, 0, 0);
    print(name, size, g, -LONG / 2 + 0.55, 0, DEEP / 2 + 0.014, { small: true });
    const numbers = Array.from({ length: i === 2 ? 4 : 1 }, (_, k) => print(`${votes + k}`, 1.02, g, LONG / 2 - 1.05, 0, DEEP / 2 + 0.014, { align: "middle" }));
    return { g, glow, numbers, sway: w.sway(L.x, BASE + HIGH * (3.5 - i), L.z + 3, 0.3) };
  });
  const level = (i: number) => BASE + HIGH * (i + 0.5);

  // ---------- the push, and three people who vote ----------
  const people = PEOPLE.slice(0, 3).map((c, i) => {
    const at = L.crowd.clone().add(tall ? vec((i % 2) * 0.7 - i * 0.1, 0, i * 2.1) : vec(i * 1.9, 0, (i % 2) * 1.6)), p = person(w, root, c);
    p.g.position.copy(at);
    return { ...p, at, sway: w.sway(at.x, 1.6, at.z, 0.9) };
  });
  const h = 1.7, th = 0.34, first = people[0].at;
  const arrive = row(tall ? [vec(first.x - 4.4, 0, first.z - 8), vec(first.x - 3.4, 0, first.z - 4), vec(first.x - 2.2, 0, first.z - 1), vec(first.x - 1.6, 0, first.z)] : [vec(first.x - 8.6, 0, first.z - 5), vec(first.x - 5.4, 0, first.z - 3.2), vec(first.x - 3, 0, first.z - 0.8), vec(first.x - 1.75, 0, first.z)], { h, t: th, gap: 0.94, beat: 0.095, start: 0.25, colours: ["cream"], last: (t) => lean(t - hit()) });
  const lean = drop(h, 5, Math.asin(clamp(1 / h, 0, 1)), 0.12), hit = () => arrive.hits[arrive.hits.length - 1], chain = dominoes(arrive.list, arrive.size, root);
  const FLY = 0.62, votes = people.map((p, i) => {
    const at = arrive.end + 0.05 + i * 0.62, a = arrow(w, root, PEOPLE[i], 1);
    return { ...a, at, from: p.at.clone().setY(3.2), to: vec(L.x + LONG / 2 - 1.05, level(1), L.z + DEEP / 2 + 0.3) };
  });

  // ---------- pulled out, up and on top ----------
  const PULL = votes[2].at + FLY + 0.35, OUT = 0.36, UP = 0.62, thud = plunge(0.75, 0.24), TOP = PULL + OUT + UP + thud.lands, gap = plunge(HIGH, 0.16);
  // ---------- then it is its turn: along, and over the edge until it leans on the turntable ----------
  const DECK = 1.5, EDGE = LONG / 2, over = LONG * 0.62, SLIDE = TOP + 0.75, LONG_SLIDE = 0.62, TIP = SLIDE + LONG_SLIDE * 0.8;
  const DW = tall ? 10.4 : 9.4, DD = tall ? 7.6 : 7.4, sill = level(2) + HIGH / 2, reach = L.deck.x - DW / 2 - (L.x + EDGE);
  // How far it can turn before its lower side meets the top left edge of the turntable (or, on a phone, a stop in front of it).
  const flat = tall ? 0.62 : Math.atan2(sill - DECK - 0.1, reach), fall = drop(LONG * 1.2, 0.5, flat, 0.14);
  let LEANT = TIP;
  while (fall(LEANT - TIP) < flat - 1e-3) LEANT += 1 / 120;
  const pivot = vec(L.x + EDGE, sill, L.z);

  // ---------- the turntable ----------
  const deck = group(root, L.deck.x, 0, L.deck.z), px = tall ? -0.9 : -0.8;
  put(block(DW, DECK - 0.25, DD, 0.3), paint("cream", { roughness: 0.5, clearcoat: 0.5 }), deck, 0, 0.25 + (DECK - 0.25) / 2, 0);
  for (const x of [-1, 1]) for (const z of [-1, 1]) put(rod(0.42, 0.3), paint("ink"), deck, x * (DW / 2 - 0.9), 0.15, z * (DD / 2 - 0.9));
  const plate = group(deck, px, DECK, 0);
  put(rod(DISC + 0.22, 0.22), chrome, plate, 0, 0.11, 0);
  put(rod(0.1, 0.75), chrome, plate, 0, 0.45, 0);
  const SPOT = vec(L.deck.x + px, DECK + 0.31, L.deck.z);
  // The arm: a post, a bent bar and a head.
  const arm = group(deck, DW / 2 - 1.05, DECK, -DD / 2 + 1.15);
  put(rod(0.62, 0.4), paint("ink"), arm, 0, 0.2, 0);
  put(rod(0.26, 1), chrome, arm, 0, 0.6, 0);
  const swing = group(arm, 0, 1, 0), LEN = 4.55;
  put(rod(0.12, LEN + 1).rotateX(Math.PI / 2), steel(), swing, 0, 0, LEN / 2 - 0.5);
  put(block(0.62, 0.42, 0.6, 0.1), paint("ink"), swing, 0, 0, -1);
  put(block(0.5, 0.34, 0.95, 0.1), paint("red"), swing, 0, -0.12, LEN);
  const on = { value: 0 };
  put(new THREE.SphereGeometry(0.24, 20, 14), w.keep(lacquer("red", {}, { glow: on })), deck, DW / 2 - 0.9, DECK + 0.05, DD / 2 - 0.9);

  // ---------- the record ----------
  const disc = group(root), black = w.keep(lacquer("#141a4d", { roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 }));
  put(rod(DISC, 0.16), black, disc);
  for (let r = 1.35; r < DISC - 0.1; r += 0.27) {
    const groove = put(new THREE.TorusGeometry(r, 0.022, 6, 72).rotateX(Math.PI / 2), paint("#33407f", { roughness: 0.3 }), disc, 0, 0.082, 0);
    groove.castShadow = false;
  }
  const label = { value: 0.3 };
  put(rod(1.05, 0.2), w.keep(lacquer("pink", {}, { glow: label })), disc);
  const word = print("Song three", 0.3, disc, 0, 0.115, 0.42, { align: "middle", small: true });
  word.rotation.x = -Math.PI / 2;
  put(rod(0.1, 0.24), paint("ink"), disc);

  const GONE = LEANT + 0.12, SLIP = 0.62, LAND = GONE + SLIP + 0.34, ARM = LAND + 0.35, PLAY = ARM + 0.75, SPIN = 5.2, END = PLAY + SPIN + 0.5;
  // It spins up when it lands and is let go near the end, so that its label stops the right way up.
  const turned = (t: number) => {
    const a = clamp(t - LAND, 0, 0.8), b = clamp(t - LAND - 0.8, 0, PLAY + SPIN - 1.6 - LAND - 0.8), c = clamp(t - (PLAY + SPIN - 1.6), 0, 2);
    return a * a * 0.625 + b + c - (c * c) / 4;
  }, all = turned(END), rate = (Math.ceil((all * 4.6) / (Math.PI * 2)) * Math.PI * 2) / all;

  // ---------- the music ----------
  const N = tall ? 13 : 21, RAINBOW = ["red", "orange", "butter", "mint", "sky", "cobalt", "lilac", "pink"].map((c) => colour(c as Colour)), bw = tall ? 0.8 : 0.72;
  const bars = many(block(bw, 1, bw, 0.16).translate(0, 0.5, 0), Array.from({ length: N }, (_, i) => {
    const x = (i / (N - 1)) * (RAINBOW.length - 1), a = Math.floor(Math.min(x, RAINBOW.length - 1.001));
    return RAINBOW[a].clone().lerp(RAINBOW[a + 1], x - a);
  }), root);
  const M = new THREE.Matrix4(), spot = (i: number) => {
    const a = (i / (N - 1) - 0.5) * 1.75 + (tall ? 0 : 0.28), r = tall ? 9.4 : 9;
    return tall ? vec(L.deck.x - 1.4 + Math.sin(a) * r * 0.82, 0, L.z - 3 - Math.cos(a) * 2.4) : vec(L.deck.x + 0.6 + Math.sin(a) * r, 0, L.deck.z + 1.4 - Math.cos(a) * r);
  };
  const loud = (i: number, t: number) => {
    const u = t - PLAY, beat = Math.exp(-(((u * 2.1) % 1) * 3.4)), wave = 0.5 + 0.5 * Math.sin(u * 5.1 + i * 0.9), hum = 0.5 + 0.5 * Math.sin(u * 8.7 - i * 1.7);
    return (tall ? 3.4 : 0.35) + (tall ? 8 : 6.6) * (0.35 * beat + 0.4 * wave * (0.4 + 0.6 * beat) + 0.3 * hum * wave) * (0.55 + 0.45 * Math.cos((i / (N - 1) - 0.5) * 2.4));
  };
  const hot = w.lamp(L.deck.x, L.deck.z + 1, colour("pink"), 15), warm = w.lamp(L.x, L.z + 5, colour("butter"), 12), glowing = w.lamp(L.deck.x + 2, L.deck.z - 7, colour("cobalt"), 16);

  const axis = vec(0, 0, 0), p = vec(0, 0, 0), q = vec(0, 0, 0);
  return {
    root, END, score: [...votes.map((v): Hit => [v.at + FLY, "note"]), [TOP, "thud", 0.4], [LEANT, "wood", 0.7], [LAND, "thud", 0.6], [ARM + 0.4, "tick"], ...beats(Math.floor(SPIN / 0.15), PLAY, 0.15, "wood", 0.3)], lamps: w.lamps, loose: w.loose, dispose: w.dispose,
    set(t) {
      chain.set(t);
      const playing = step(PLAY, PLAY + 0.3, t) * (1 - step(PLAY + SPIN - 1.4, PLAY + SPIN + 0.2, t)), pulse = Math.exp(-(((Math.max(0, t - PLAY) * 2.1) % 1) * 4));
      // Everyone who votes hops, and hops again to the music.
      people.forEach((q, i) => {
        const u = t - votes[i].at + 0.24, k = clamp(u / 0.42), dance = playing * Math.abs(Math.sin((t - PLAY) * Math.PI * 2.1 + i * 0.5)) * 0.4;
        q.g.position.y = 4.4 * k * (1 - k) * 0.9 + dance;
        q.g.scale.set(1, 1 - 0.14 * Math.sin(clamp((u + 0.16) / 0.16) * Math.PI) * (u < 0 ? 1 : 0), 1);
        q.g.rotation.set(q.sway.z, 0, -q.sway.x + 0.12 * playing * Math.sin((t - PLAY) * Math.PI * 2.1 + i));
        q.glow.value = 0.22 + 0.5 * playing * pulse + 0.5 * Math.exp(-Math.abs(u - 0.2) * 5);
      });
      let bump = 0, count = 0;
      votes.forEach((v) => {
        const u = lin(v.at, v.at + FLY, t), land = t - v.at - FLY;
        v.m.visible = u > 0 && u < 1;
        v.m.position.lerpVectors(v.from, v.to, u);
        v.m.position.y += (tall ? 3.4 : 4.4) * 4 * u * (1 - u) * 0.6;
        v.m.scale.setScalar(step(0, 0.2, u) * (1 - 0.35 * step(0.8, 1, u)));
        v.m.rotation.set(0, u * Math.PI * 2, 0);
        bump += ring(land, 7, 26);
        if (land > 0) count++;
      });
      // The stack.
      const out = step(PULL, PULL + OUT, t), up = step(PULL + OUT * 0.75, PULL + OUT + UP * 0.7, t), back = step(PULL + OUT + UP * 0.3, PULL + OUT + UP, t), drops = gap.at(t - PULL - OUT * 0.8);
      const shake = ring(t - PULL - OUT * 0.8 - gap.lands, 9, 34) + 1.4 * ring(t - TOP, 8, 30);
      const slid = lin(SLIDE, SLIDE + LONG_SLIDE, t) ** 1.7 * over, turn = fall(t - TIP);
      sleeves.forEach((s, i) => {
        const swayed = s.sway.x * 0.3;
        s.numbers.forEach((n, k) => (n.visible = s.numbers.length === 1 || k === count));
        if (i === 2) {
          const high = level(1) + up * (level(3) - level(1) + 0.75) - (up >= 1 && t > PULL + OUT + UP ? 0.75 - thud.at(t - PULL - OUT - UP) : 0);
          s.g.position.set(L.x, high + 0.06 * bump, L.z + (DEEP + 0.5) * (out - back) + 0.05 * bump);
          s.g.rotation.set(-0.12 * Math.sin(clamp(out - back) * Math.PI) * 0.5, 0, 0);
          if (t > SLIDE) {
            // Turned about the edge it hangs over.
            q.set(slid - EDGE, HIGH / 2, 0).applyAxisAngle(axis.set(0, 0, 1), -turn);
            s.g.position.copy(pivot).add(q);
            s.g.rotation.set(0, 0, -turn);
          }
          s.glow.value = 0.2 + 0.7 * Math.exp(-Math.max(0, t - votes[0].at - FLY) * 0.5) * (count ? 1 : 0) + 0.25 * step(PULL, TOP, t);
        } else {
          s.g.position.set(L.x, (i === 3 ? level(0) : level(2 - i) + (t > PULL + OUT * 0.8 ? drops : HIGH)) + 0.02 * shake, L.z);
          s.g.rotation.set(0, 0, -swayed * 0.4 + (i === 3 ? 0 : 0.006 * shake));
          s.glow.value = 0.18;
        }
      });
      // The record goes down the slope inside its sleeve, off the end, and levels out over the pin.
      const slope = (s: number) => p.copy(pivot).add(q.set(slid - EDGE + s, HIGH / 2, 0).applyAxisAngle(axis.set(0, 0, 1), -turn));
      const run = lin(GONE, GONE + SLIP, t), hop = lin(GONE + SLIP, LAND, t);
      const far = LONG / 2 + DISC * 0.35;
      if (t < GONE + SLIP) {
        if (t > SLIDE) slope(run * run * far);
        else p.copy(sleeves[2].g.position);
        disc.position.copy(p);
        disc.rotation.set(0, 0, t > SLIDE ? -turn : 0);
      } else {
        slope(far);
        const T = LAND - GONE - SLIP, x = hop;
        disc.position.set(mix(p.x, SPOT.x, x), mix(p.y, SPOT.y, x) + 0.5 * G * T * T * 0.42 * x * (1 - x) * 2, mix(p.z, SPOT.z, x));
        disc.rotation.set(0, 0, -turn * (1 - step(0, 0.9, x)));
      }
      const landed = t - LAND;
      disc.visible = t > SLIDE;
      if (landed > 0) {
        disc.rotation.set(0.02 * ring(landed, 7, 30), 0, 0);
        disc.rotateY(-turned(t) * rate);
        plate.rotation.y = -turned(t) * rate;
      } else plate.rotation.y = 0;
      label.value = 0.3 + 0.7 * playing * pulse;
      // The arm comes over, and is lowered.
      const swung = step(ARM, ARM + 0.6, t), sweep = 0.09 * lin(PLAY, PLAY + SPIN, t);
      swing.rotation.set(-0.12 * (1 - step(ARM + 0.45, ARM + 0.75, t)), 0, 0);
      swing.rotation.y = -(0.02 + 0.52 * swung + sweep);
      on.value = 0.15 + 1.3 * step(LAND, LAND + 0.1, t);
      for (let i = 0; i < N; i++) {
        const rise = Math.max(0, getUp(t - PLAY + 0.5 - Math.abs(i - (N - 1) / 2) * 0.03, 0.35) + 1), k = rise * mix((tall ? 3 : 0.6) + (tall ? 5.5 : 2.4) * (0.5 + 0.5 * Math.cos((i / (N - 1) - 0.5) * Math.PI * 2)), loud(i, t), playing);
        bars.set(i, rise > 0.01 ? M.makeScale(1, k, 1).setPosition(spot(i)) : M.makeScale(0, 0, 0), rise ? 0.35 + 0.16 * k * (0.4 + 0.6 * playing) : 0);
      }
      bars.done();
      hot.value = playing * (0.5 + 0.9 * pulse) + 0.3 * step(LAND, LAND + 0.4, t);
      glowing.value = playing * (0.6 + 0.5 * pulse);
      warm.value = 0.35 * step(0.5, 1.5, t);
    },
    shots: tall
      ? [see(-1, [-7, 0, 0], 30, 0.9, 28, -0.2), see(arrive.end, [-3, 3, -1], 28, 0.42, 29, -0.12), see(PULL + 0.4, [-1.6, 3.4, -2], 28, 0.4, 28, -0.04), see(LEANT, [-0.2, 1.6, 0], 29, 0.5, 28, 0.02), see(PLAY + 1, [0.3, 1, 0], 30, 0.52, 28, 0.05), see(END, [0.3, 0.6, 0], 31, 0.54, 28)]
      : [see(-1, [-14, 0, 0], 20, 0.8, 28, -0.3), see(arrive.end, [-7, 2.6, 0], 17.5, 0.3, 29, -0.14), see(PULL + 0.4, [-1.4, 3.4, 0], 18.6, 0.27, 28, -0.05), see(LEANT, [2.6, 2.7, 0], 18.6, 0.32, 28, 0.02), see(PLAY + 1, [3.4, 2.3, 0], 19.4, 0.33, 28, 0.05), see(END, [2.4, 2, 0], 20.4, 0.34, 28)],
  };
}

/** Who voted for what, as pegs in a board. There is one hole for each person and song, and voting again takes the peg back out. */
function closer(tall: boolean): Scene {
  const w = workshop(), { root } = w, NAMES = ["One", "Two", "Three", "Four"], CELL = tall ? 2.5 : 2.6, PEG = 0.7;
  const at = tall ? vec(1.1, 0, -2) : vec(9.4, 0, -2), g = group(root, at.x, 0, at.z), TOP = 1.7 + CELL * 4;
  put(block(CELL * 4 + 0.8, CELL * 4 + 1.9, 0.5, 0.3), w.keep(lacquer("cream", { roughness: 0.55, clearcoat: 0.4 }, { glow: { value: 0.22 } })), g, 0, 1.7 + CELL * 2 + 0.65, 0);
  put(block(CELL * 4 + 1.5, 1.75, 2.6, 0.24), paint("ink"), g, 0, 0.875, 0);
  const x = (song: number) => (song - 1.5) * CELL, y = (who: number) => TOP - CELL * (who + 0.5);
  const holes = many(rod(PEG + 0.12, 0.08).rotateX(Math.PI / 2), Array.from({ length: 16 }, () => colour("#d9cdb4")), g), M = new THREE.Matrix4();
  for (let i = 0; i < 16; i++) holes.set(i, M.makeTranslation(x(i % 4), y(Math.floor(i / 4)), 0.24));
  holes.done();
  const crowd = PEOPLE.map((c, i) => {
    const p = person(w, g, c, 0.6), px = -CELL * 2 - (tall ? 1.7 : 1.9);
    put(block(1.9, 0.24, 1.5, 0.1), paint("ink"), g, px, y(i) - 0.98, 0.1);
    p.g.position.set(px, y(i) - 0.86, 0.1);
    return { ...p, sway: w.sway(at.x + px, y(i), at.z, 0.9) };
  });
  NAMES.forEach((n, i) => print(n, n.length > 4 ? 0.56 : 0.66, g, x(i), TOP + 0.62, 0.262, { small: true, align: "middle" }));

  // ---------- votes, in the order they are given. The one marked `again` takes an earlier one back ----------
  const GO = 0.5, EVERY = 0.52, FLY = 0.46;
  const list = [[0, 0], [1, 2], [2, 1], [3, 2], [0, 2], [1, 0], [0, 2, 1], [2, 2], [3, 3]].map(([who, song, again], i) => ({ who, song, again: !!again, at: GO + i * EVERY + (i > 6 ? 0.75 : 0), i }));
  const AGAIN = list.find((v) => v.again)!, back = list.find((v) => v.who === AGAIN.who && v.song === AGAIN.song)!;
  const pegs = list.filter((v) => !v.again).map((v) => {
    const glow = { value: 0.4 }, m = put(rod(PEG, 0.7).rotateX(Math.PI / 2), w.keep(lacquer(PEOPLE[v.who], { roughness: 0.4, clearcoat: 0.7 }, { glow })), g);
    return { ...v, m, glow };
  });
  const totals = NAMES.map((_, song) => {
    const mine = list.filter((v) => v.song === song).map((v) => ({ at: v.at + (v.again ? 0.1 : FLY), n: v.again ? -1 : 1 }));
    return { mine, faces: Array.from({ length: 4 }, (_, n) => print(`${n}`, 0.95, g, x(song), 0.86, 1.312, { align: "middle", ink: chalk })) };
  });
  const last = list[list.length - 1].at + FLY, NEXT = last + 0.55, END = NEXT + 1.5;
  // The song with the most votes is up next.
  const shine = { value: 0 }, flag = group(g, x(2), TOP + 1.75, 0.1);
  put(block(CELL * 1.02, 1.25, 0.34, 0.16), w.keep(lacquer("red", {}, { glow: shine })), flag, 0, 0.62, 0);
  print("Next", 0.62, flag, 0, 0.62, 0.182, { align: "middle", ink: chalk });
  const glow = w.lamp(at.x, at.z + 4, colour("butter"), 13);
  return {
    root, END, score: [...list.map((v): Hit => [v.at + FLY, "wood", 0.5]), [NEXT, "bell", 0.5]], lamps: w.lamps, loose: w.loose, dispose: w.dispose,
    set(t) {
      crowd.forEach((c, i) => {
        const mine = list.filter((v) => v.who === i), k = mine.reduce((s, v) => s + 4 * clamp((t - v.at + 0.16) / 0.34) * (1 - clamp((t - v.at + 0.16) / 0.34)), 0);
        c.g.position.y = y(i) - 0.86 + 0.4 * k;
        c.g.rotation.set(c.sway.z, 0, -c.sway.x);
        c.glow.value = 0.25 + 0.5 * k;
      });
      pegs.forEach((v) => {
        const u = lin(v.at, v.at + FLY, t), px = -CELL * 2 - 1.9, l = t - v.at - FLY;
        v.m.visible = u > 0;
        const e = u * u * (3 - 2 * u);
        v.m.position.set(mix(px, x(v.song), e), y(v.who) + 0.2 * Math.sin(u * Math.PI), 0.5 + 2.4 * Math.sin(u * Math.PI) * (1 - 0.3 * u));
        v.m.rotation.set(0, 0, 0);
        v.m.scale.setScalar(step(0, 0.25, u));
        v.glow.value = 0.38 + 0.9 * (l > 0 ? Math.exp(-l * 3) : 0);
        if (l <= 0) return;
        v.m.position.z = 0.42 + 0.05 * ring(l, 10, 40);
        if (v.i !== back.i || t < AGAIN.at) return;
        // Out of its hole and home again.
        const o = lin(AGAIN.at, AGAIN.at + 0.62, t), r = o * o * (3 - 2 * o);
        v.m.position.set(mix(x(v.song), px, r), y(v.who) + 0.5 * Math.sin(o * Math.PI), 0.42 + 2.6 * Math.sin(o * Math.PI));
        v.m.rotation.z = r * Math.PI * 2;
        v.m.scale.setScalar(1 - step(0.8, 1, o));
        v.m.visible = o < 1;
      });
      totals.forEach(({ mine, faces }) => {
        const past = mine.filter((m) => t > m.at), n = past.reduce((s, m) => s + m.n, 0);
        faces.forEach((f, k) => {
          f.visible = k === n;
          f.scale.setScalar(1 + 0.35 * (past.length ? Math.exp(-(t - past[past.length - 1].at) * 6) : 0));
        });
      });
      flag.visible = t > NEXT;
      flag.rotation.x = (-getUp(t - NEXT, 0.36) * Math.PI) / 2;
      shine.value = 0.3 + 0.9 * step(NEXT, NEXT + 0.3, t);
      glow.value = 0.3 + 0.5 * step(NEXT, NEXT + 0.3, t);
    },
    shots: tall
      ? [see(-1, [0.2, 5.6, 0], 30, 0.2, 28, 0.16), see(END - 2, [0, 5.4, 0], 31, 0.24, 28, 0.02), see(END, [0, 5, 0], 32, 0.26, 28)]
      : [see(-1, [3.6, 6.4, 0], 20, 0.16, 28, 0.14), see(AGAIN.at, [4.2, 6.2, 0], 19.4, 0.18, 28, 0.04), see(END, [3.8, 6.4, 0], 21.4, 0.2, 28)],
  };
}

const world: World = { story, closer };
export default world;
