import * as THREE from "three";
import { clamp, G, mix, ring, rng, step } from "../maths";
import { block, chrome, dominoes, group, paint, put, rod, vec } from "../parts";
import { colour, lacquer } from "../set";
import { see } from "../shots";
import { drop, heart, many, pop, print, row, workshop, type Scene, type World } from "./scene";
import { row as beats, type Hit } from "../score";

/** Something behind the door knocks. The pins fly out, the door comes down flat, and everybody's posts pour out over it. */
function story(tall: boolean): Scene {
  const w = workshop(), { root } = w;
  const at = tall ? vec(0.2, 0, -7) : vec(2.6, 0, -5.4), DW = 5, DH = tall ? 9.6 : 9.4, SILL = 0.46, POST = 0.85;

  // ---------- the frame, and the light behind it ----------
  const frame = group(root, at.x, 0, at.z), lit = { value: 0.3 }, cream = w.keep(lacquer("cream", { roughness: 0.5, clearcoat: 0.5 }, { glow: lit }));
  for (const s of [-1, 1]) put(block(POST, SILL + DH + 0.2, 1.5, 0.14), cream, frame, s * (DW / 2 + POST / 2 + 0.06), (SILL + DH + 0.2) / 2, 0);
  put(block(DW + POST * 2 + 0.7, 1, 1.8, 0.18), cream, frame, 0, SILL + DH + 0.62, 0);
  put(block(DW + POST * 2 + 0.3, SILL - 0.06, 1.9, 0.12), cream, frame, 0, (SILL - 0.06) / 2, 0);
  const inside = { value: 0 }, party = put(block(DW + 0.3, DH + 0.2, 0.12, 0.04), w.keep(lacquer("butter", { roughness: 0.9, clearcoat: 0 }, { glow: inside })), frame, 0, SILL + DH / 2, -0.55);
  party.receiveShadow = false;

  // ---------- the door, its hinges and their pins ----------
  const LOWER = 1.7, UPPER = DH - 1.7, flat = group(root, at.x, SILL, at.z + 0.42), leaf = group(flat, -DW / 2, LOWER, -0.24);
  const red = w.keep(lacquer("red", { roughness: 0.4, clearcoat: 0.7 }, { glow: { value: 0.22 } })), deep = paint("#c42208", { roughness: 0.5, clearcoat: 0.5 });
  put(block(DW - 0.06, DH, 0.44, 0.1), red, leaf, DW / 2, DH / 2 - LOWER, 0);
  for (const side of [-1, 1]) {
    for (const [x, y, h] of [[-1, 0.27, 0.42], [1, 0.27, 0.42], [-1, 0.73, 0.4], [1, 0.73, 0.4]]) {
      put(block(DW * 0.36, DH * h, 0.1, 0.05), deep, leaf, DW / 2 + x * DW * 0.215, DH * y - LOWER, side * 0.21);
      put(block(DW * 0.36 - 0.42, DH * h - 0.42, 0.14, 0.06), red, leaf, DW / 2 + x * DW * 0.215, DH * y - LOWER, side * 0.24);
    }
    put(rod(0.3, 0.08).rotateX(Math.PI / 2), chrome, leaf, DW - 0.5, DH * 0.5 - LOWER, side * 0.25);
    put(new THREE.SphereGeometry(0.32, 28, 18), chrome, leaf, DW - 0.5, DH * 0.5 - LOWER, side * 0.52);
  }
  const brass = w.keep(lacquer("gold", { roughness: 0.35, clearcoat: 0.8 }, { glow: { value: 0.18 } }));
  for (const y of [LOWER, UPPER]) {
    put(block(0.86, 0.95, 0.1, 0.04), brass, frame, -DW / 2 - 0.5, SILL + y, 0.77);
    put(block(0.86, 0.95, 0.1, 0.04), brass, leaf, 0.5, y - LOWER, 0.24);
  }
  const pins = [UPPER, LOWER].map((y) => {
    const m = group(root, at.x - DW / 2 - 0.02, SILL + y, at.z + 0.86);
    put(rod(0.13, 1.25), brass, m);
    put(new THREE.SphereGeometry(0.2, 18, 12), brass, m, 0, 0.64, 0);
    return m;
  });

  // ---------- the push ----------
  const h = 2.4, th = 0.44, edge = at.x - DW / 2 - POST - 0.1, lx = edge - 1.75, z = at.z + 0.2;
  const arrive = row(tall ? [vec(lx - 2.4, 0, z + 10), vec(lx - 1.8, 0, z + 6), vec(lx - 1.1, 0, z + 2.4), vec(lx, 0, z)] : [vec(lx - 10.6, 0, z - 6.4), vec(lx - 6.6, 0, z - 4.4), vec(lx - 2.8, 0, z - 1.2), vec(lx, 0, z)], { h, t: th, gap: 1.22, beat: 0.105, start: 0.25, colours: ["butter"], last: (t) => lean(t - hit()) });
  const lean = drop(h, 5, Math.asin(clamp((1.75 - th / 2) / h, 0, 1)), 0.1), hit = () => arrive.hits[arrive.hits.length - 1], chain = dominoes(arrive.list, arrive.size, root);

  // ---------- when things happen ----------
  const K = arrive.end + 0.2, knocks = [K, K + 0.62, K + 1.12, K + 1.5], ONE = K + 1.5, TWO = ONE + 0.95, DOWN = TWO + 0.12, fall = drop(DH, 0.35, Math.PI / 2, 0.1);
  let SLAM = DOWN;
  while (fall(SLAM - DOWN) < Math.PI / 2 - 1e-3) SLAM += 1 / 240;
  const sag = drop(DH * 2.4, 0.15, 0.075, 0.3), OPEN = DOWN + (SLAM - DOWN) * 0.62;
  const fly = (u: number, v: THREE.Vector3, y0: number, low: number) => {
    // Up, down, one hop and then lying still.
    const T = (v.y + Math.sqrt(v.y * v.y + 2 * G * (y0 - low))) / G, T2 = 0.34, k = u < T ? 0 : clamp((u - T) / T2);
    return { x: v.x * Math.min(u, T) + v.x * 0.5 * T2 * k * (2 - k), y: u < T ? y0 + v.y * u - (G * u * u) / 2 : low + (G * T2 * T2 * k * (1 - k)) / 2, z: v.z * Math.min(u, T) + v.z * 0.5 * T2 * k * (2 - k), done: clamp(u / (T + T2)) };
  };

  // ---------- everybody's posts ----------
  const N = tall ? 30 : 38, CW = 3.1, CH = 2.15, THICK = 0.17, rand = rng(11), PAINTS = ["cream", "pink", "mint", "sky", "butter", "orange", "cream", "lilac"].map(colour), INKS = ["red", "cobalt", "ink", "orange", "ink"].map(colour);
  const spots: { x: number; z: number; y: number }[] = [];
  const doorway = at.z + 0.9, long = DH;
  for (let tries = 0; spots.length < N && tries < 4000; tries++) {
    const x = tall ? mix(-6.4, 6.6, rand()) : mix(-11, 16.5, rand()), z_ = tall ? mix(doorway + 0.4, 6.6, rand()) : mix(doorway - 0.8, 5.6, rand());
    // Nothing behind the words, and nothing where the dominoes lie.
    if (!tall && x < at.x - 3.2 && (z_ > -2.4 + (x + 11) * 0.12 || z_ < z + 1.6)) continue;
    if (tall && x < -4.6 && z_ < 5) continue;
    if (Math.abs(x - at.x) < 4.6 && z_ < doorway + 0.4) continue;
    // Fill the floor first, and only then lie on top of each other.
    const need = spots.length < N * 0.62 ? 2.55 : 1.35;
    if (spots.some((s) => Math.hypot((s.x - x) * 0.85, s.z - z_) < need * (tries > 2600 ? 0.6 : 1))) continue;
    const onDoor = Math.abs(x - at.x) < DW / 2 + CW * 0.45 && z_ < at.z + long + 0.6 + CH * 0.3 ? 0.62 : 0;
    const under = spots.reduce((m, s) => (Math.abs(s.x - x) < CW * 0.98 && Math.abs(s.z - z_) < CH * 1.12 ? Math.max(m, s.y + THICK + 0.03) : m), onDoor + THICK / 2);
    spots.push({ x, z: z_, y: under });
  }
  // Those that end up underneath come out first.
  const cards = spots.map((s, i) => {
    const wait = i * (tall ? 0.066 : 0.056), from = vec(at.x + (rand() - 0.5) * 2.6, SILL + 1.4 + rand() * (DH - 3), at.z - 0.2), T = 0.62 + 0.4 * rand() + 0.02 * Math.hypot(s.x - from.x, s.z - from.z);
    const dx = s.x - from.x, dz = s.z - from.z, far = Math.hypot(dx, dz) || 1;
    return { ...s, from, T, at: OPEN + wait, up: (s.y - from.y + (G * T * T) / 2) / T, dx: dx / far, dz: dz / far, yaw: (rand() - 0.5) * 0.9, turns: rand() < 0.45 ? 2 : 1, roll: (rand() - 0.5) * 2.2, picture: rand() < 0.42 };
  });
  const LAST = Math.max(...cards.map((c) => c.at + c.T)), part = (g: THREE.BufferGeometry, x: number, y: number, z_: number) => g.translate(x, y, z_);
  const face = THICK / 2 + 0.012, hide = new THREE.Matrix4().makeScale(0, 0, 0);
  const body = many(block(CW, CH, THICK, 0.08), cards.map((_, i) => PAINTS[i % PAINTS.length]), root);
  const dots = many(part(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 28).rotateX(Math.PI / 2), -CW / 2 + 0.52, CH / 2 - 0.5, face), cards.map((_, i) => INKS[i % INKS.length]), root);
  const line = (long_: number, y: number, x: number) => many(part(new THREE.BoxGeometry(long_, 0.17, 0.03), x + long_ / 2, y, face), cards.map(() => colour("ink")), root);
  const name = line(1.3, CH / 2 - 0.5, -CW / 2 + 1.02), one = line(CW - 0.6, -0.16, -CW / 2 + 0.3), two = line(CW - 1.5, -0.56, -CW / 2 + 0.3);
  const photo = many(part(new THREE.BoxGeometry(CW - 0.6, 1.02, 0.03), 0, -0.36, face + 0.012), cards.map((_, i) => INKS[(i * 3 + 1) % INKS.length].clone().lerp(colour("cream"), 0.25)), root);
  const parts = [body, dots, name, one, two, photo];

  // ---------- and the hearts they get ----------
  const liked = cards.map((c, i) => ({ c, i })).filter(({ c }) => !spots.some((s) => s.y > c.y + 0.05 && Math.abs(s.x - c.x) < CW && Math.abs(s.z - c.z) < CH)).filter((_, i) => i % 3 === 0).slice(0, 7);
  const hearts = liked.map(({ c }, i) => ({ c, at: LAST + 0.1 + i * 0.16, m: put(heart(1.25), w.keep(lacquer("red", { roughness: 0.3, clearcoat: 0.9 }, { glow: { value: 0.75 } })), root), sway: w.sway(c.x, 1, c.z, 1) }));
  const END = LAST + 0.1 + hearts.length * 0.16 + 1.5;

  const glow = w.lamp(at.x, at.z + 3.5, colour("butter"), 17), spill = w.lamp(at.x + (tall ? 1 : 6), tall ? 2 : 0, colour("pink"), 13);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), one_ = vec(1, 1, 1), p = vec(0, 0, 0);
  return {
    root, END, score: [...knocks.map((t, i): Hit => [t, "thud", 0.5 + i * 0.12]), [ONE, "steel", 0.7], [TWO, "steel", 0.7], [SLAM, "thud"], ...cards.map((c): Hit => [c.at + c.T, "wood", 0.15]), ...hearts.map((h): Hit => [h.at, "glass"])], lamps: w.lamps, loose: w.loose, dispose: w.dispose,
    set(t) {
      chain.set(t);
      // Each knock is harder than the last.
      const knock = knocks.reduce((s, k, i) => s + (0.5 + i * 0.35) * ring(t - k, 9, 38), 0), peek = knocks.reduce((s, k, i) => s + (t > k ? (0.4 + i * 0.3) * Math.exp(-(t - k) * 5) : 0), 0);
      const down = fall(t - DOWN), slam = ring(t - SLAM, 6, 30), hang = sag(t - ONE) + 0.02 * ring(t - ONE - 0.3, 3, 14);
      flat.rotation.x = down;
      flat.position.y = SILL - (SILL - 0.02) * step(0.5, 1.45, down) + 0.05 * Math.max(0, slam);
      flat.position.z = at.z + 0.42 + 0.35 * step(0.2, 1.5, down);
      leaf.rotation.z = -hang;
      leaf.position.z = -0.24 + 0.05 * Math.max(0, knock) + (t > ONE ? 0.1 * step(ONE, ONE + 0.2, t) : 0);
      frame.rotation.x = 0.008 * knock;
      frame.rotation.z = -0.006 * ring(t - hit() - 0.12, 7, 30) + 0.01 * slam;
      pins.forEach((m, i) => {
        const off = i ? TWO : ONE, u = t - off, home = vec(at.x - DW / 2 - 0.02, SILL + (i ? LOWER : UPPER), at.z + 0.86);
        if (u <= 0) {
          // Works its way up a little with every knock.
          const loose = knocks.filter((k) => t > k).length * 0.09;
          m.position.copy(home).setY(home.y + (i && t < ONE ? loose * 0.4 : loose) + 0.05 * Math.abs(knock));
          m.rotation.set(0, 0, 0);
          return;
        }
        const f = fly(u, vec(i ? -3.4 : tall ? -2.6 : -5, i ? 7 : 8.5, i ? 5 : 4), home.y + 0.4, 0.2);
        m.position.set(home.x + f.x, f.y, home.z + f.z);
        const e = f.done * (2 - f.done);
        m.rotation.set(e * Math.PI * (i ? 2.5 : 4.5), 0, e * 0.7);
      });
      let falling = 0;
      cards.forEach((c, i) => {
        const u = t - c.at, l = u - c.T;
        if (u <= 0) return parts.forEach((q) => q.set(i, hide));
        const k = clamp(u / c.T), e = k * (1.35 - 0.35 * k), slide = 0.7;
        if (l < 0) {
          p.set(mix(c.from.x, c.x - c.dx * slide, k), c.from.y + c.up * u - (G * u * u) / 2, mix(c.from.z, c.z - c.dz * slide, k));
          falling = Math.max(falling, 1);
        } else {
          const left = slide * Math.exp(-l * 7);
          p.set(c.x - c.dx * left, c.y + 0.5 * Math.max(0, 0.3 - l) * l * 6, c.z - c.dz * left);
        }
        // Ends on its back, the right way up for whoever is watching.
        const spin = -Math.PI / 2 + (1 - e) * (Math.PI / 2 + Math.PI * 2 * (c.turns - 1) + Math.PI * 2);
        E.set(spin + (l > 0 ? 0.12 * Math.max(0, ring(l, 12, 30)) : 0), c.yaw * e, c.roll * (1 - e) * k * 2, "YXZ");
        M.compose(p, Q.setFromEuler(E), one_);
        const flash = 0.3 + (l > 0 ? 0.35 * Math.exp(-l * 2) : 0.35);
        body.set(i, M, flash);
        dots.set(i, M, 0.4);
        name.set(i, M, 0);
        one.set(i, c.picture ? hide : M, 0);
        two.set(i, c.picture ? hide : M, 0);
        photo.set(i, c.picture ? M : hide, 0.3);
      });
      parts.forEach((q) => q.done());
      hearts.forEach(({ c, at: born, m, sway }) => {
        const u = t - born, k = pop(u / 0.36, 2.2);
        m.visible = u > 0;
        m.scale.setScalar(Math.max(0.001, k));
        m.position.set(c.x + 0.9, c.y + 0.1 + 0.95 * k + 0.6 * Math.max(0, ring(u - 0.1, 4, 9)), c.z);
        m.rotation.set(sway.z, 0.5 * ring(u - 0.1, 2.4, 9), -sway.x);
      });
      const open = step(DOWN, OPEN, t);
      inside.value = 0.7 * peek + open * (1.15 + 0.3 * falling);
      lit.value = 0.26 + 0.25 * open + 0.2 * peek;
      glow.value = 0.6 * peek + open * 1.25;
      spill.value = 0.55 * step(OPEN + 0.8, OPEN + 2, t);
    },
    shots: tall
      ? [see(-1, [-5, 0, -2], 30, 0.9, 28, -0.2), see(hit(), [-2, 3.6, -4], 24, 0.34, 29, -0.14), see(ONE, [0.2, 5, -5], 22, 0.26, 28, -0.06), see(SLAM, [0.3, 3.8, -3], 29, 0.42, 28, 0.02), see(LAST, [0.3, 1.8, -1.4], 34, 0.56, 28, 0.05), see(END, [0.3, 1.2, -1], 35, 0.6, 28)]
      : [see(-1, [-9, 0, -2], 20, 0.8, 28, -0.3), see(hit(), [-2.4, 3.5, -4], 17.4, 0.26, 29, -0.16), see(ONE, [1, 3.7, -4], 17.2, 0.22, 28, -0.08), see(SLAM, [2.6, 3.6, -3], 19, 0.34, 28, 0.02), see(LAST, [2, 1.7, -1], 22.8, 0.44, 28, 0.05), see(END, [1.4, 1.3, -1], 23.6, 0.46, 28)],
  };
}

/** The feed: friends' posts are pulled out and go to the top, in the order they already had. */
function closer(tall: boolean): Scene {
  const w = workshop(), { root } = w, N = 7, HIGH = 1.62, WIDE = tall ? 9.6 : 9.4, FOOT = 1.3;
  const at = tall ? vec(0, 0, -2) : vec(9.4, 0, -2), feed = group(root, at.x, 0, at.z), TOP = FOOT + N * HIGH;
  put(block(WIDE + 1.4, FOOT - 0.12, 2.8, 0.26), paint("ink"), feed, 0, (FOOT - 0.12) / 2, 0);
  for (const s of [-1, 1]) put(rod(0.2, TOP + 0.6), chrome, feed, s * (WIDE / 2 + 0.36), (TOP + 0.6) / 2, 0);
  put(block(WIDE + 1.3, 0.34, 0.6, 0.12), paint("ink"), feed, 0, TOP + 0.62, 0);
  const friends = [2, 4, 5], y = (i: number) => FOOT + HIGH * (N - 1 - i + 0.5);
  const GO = 1, EACH = 1.02, moves = friends.map((from, to) => ({ from, to, at: GO + to * EACH }));
  const posts = Array.from({ length: N }, (_, i) => {
    const friend = friends.includes(i), g = group(feed), glow = { value: 0.2 }, beat = { value: 0.6 };
    put(block(WIDE, HIGH - 0.16, 0.8, 0.2), w.keep(lacquer(friend ? "butter" : "lilac", { roughness: 0.45, clearcoat: 0.6 }, { glow })), g);
    put(rod(0.42, 0.08).rotateX(Math.PI / 2), paint(friend ? "red" : "ink"), g, -WIDE / 2 + 0.85, 0, 0.42);
    print(friend ? "A friend" : "Someone else", 0.62, g, -WIDE / 2 + 1.6, 0, 0.412, { small: true });
    const like = friend ? put(heart(0.86), w.keep(lacquer("red", { roughness: 0.3, clearcoat: 0.9 }, { glow: beat })), g, WIDE / 2 - 0.95, 0, 0.5) : undefined;
    return { g, glow, beat, like, friend, i, sway: w.sway(at.x, y(i), at.z, 0.35) };
  });
  // Where every post is before each move, worked out once.
  const orders = moves.reduce((all, m) => {
    const now = [...all[all.length - 1]], id = m.from;
    now.splice(now.indexOf(id), 1);
    now.splice(m.to, 0, id);
    return [...all, now];
  }, [posts.map((q) => q.i)]);
  const DONE = GO + moves.length * EACH, END = DONE + 1.6, lamp = w.lamp(at.x, at.z + 4, colour("butter"), 13), cool = w.lamp(at.x - 6, at.z + 2, colour("pink"), 10);
  return {
    root, END, score: [...moves.map((m): Hit => [m.at + 0.84, "wood", 0.7]), ...beats(N, DONE + 0.12, 0.07, "glass")], lamps: w.lamps, loose: w.loose, dispose: w.dispose,
    set(t) {
      let hot = 0;
      posts.forEach((q) => {
        let place = orders[0].indexOf(q.i), out = 0, tilt = 0, own = -9;
        moves.forEach((m, k) => {
          const u = t - m.at, before = orders[k].indexOf(q.i), after = orders[k + 1].indexOf(q.i);
          if (q.i === m.from) {
            const pull = step(0, 0.26, u), rise = step(0.18, 0.62, u), home = step(0.58, 0.84, u);
            place += (after - before) * rise;
            out += pull - home;
            tilt += 0.09 * Math.sin(clamp((u - 0.12) / 0.6) * Math.PI);
            own = u;
          } else if (before !== after) place += (after - before) * step(0.24 + 0.03 * before, 0.6 + 0.03 * before, u);
        });
        const last = t - DONE - 0.12 - orders[3].indexOf(q.i) * 0.07, knock = own > 0 ? ring(own - 0.84, 9, 34) : 0;
        q.g.position.set(0.05 * knock, FOOT + HIGH * (N - 1 - place + 0.5), 1.7 * out + (last > 0 ? 0.35 * Math.sin(clamp(last / 0.34) * Math.PI) : 0));
        q.g.rotation.set(0, q.sway.x * 0.25, tilt);
        const mine = own > -0.3 && own < 1.4 ? step(-0.3, 0, own) * (1 - step(0.7, 1.4, own)) : 0;
        hot = Math.max(hot, mine);
        q.glow.value = (q.friend ? 0.32 : 0.16) + 0.55 * mine + (q.friend && last > 0 ? 0.3 * Math.exp(-last * 1.5) : 0);
        if (q.like) {
          q.like.scale.setScalar(1 + 0.35 * Math.max(0, ring(own + 0.3, 3, 14)));
          q.beat.value = 0.6 + 0.8 * mine;
        }
      });
      lamp.value = 0.35 + 0.6 * hot;
      cool.value = 0.3;
    },
    shots: tall
      ? [see(-1, [0, 6.6, 0], 31, 0.18, 28, 0.2), see(GO + EACH, [0, 6.4, 0], 31, 0.2, 28, 0.08), see(END, [0, 5.8, 0], 33, 0.22, 28)]
      : [see(-1, [3.6, 6.8, 0], 19.6, 0.14, 28, 0.2), see(GO + EACH, [4.2, 6.6, 0], 19, 0.16, 28, 0.08), see(END, [3.8, 6.6, 0], 21, 0.18, 28)],
  };
}

const world: World = { story, closer };
export default world;
