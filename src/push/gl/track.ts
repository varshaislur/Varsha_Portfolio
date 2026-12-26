import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Vector3 } from "three";

export type Track = ReturnType<typeof track>;

/**
 * A rail: its path, the ball's speed from the height it has lost, and which way the rails lean in a bend.
 * With `finish`, friction is chosen so that the ball arrives at about that speed.
 */
export function track(points: Vector3[], { ds = 0.05, g = 18, v0 = 2, drag = 0.0022, t0 = 0, slowest = 1.6, bank = 1, finish = 0 } = {}) {
  const curve = new CatmullRomCurve3(points, false, "centripetal");
  const raw: Vector3[] = [];
  const M = points.length * 14;
  for (let i = 0; i <= M; i++) raw.push(curve.getPoint(i / M));
  const cum = [0];
  for (let i = 1; i < raw.length; i++) cum.push(cum[i - 1] + raw[i].distanceTo(raw[i - 1]));
  const L = cum[cum.length - 1], n = Math.floor(L / ds), P: Vector3[] = [];
  for (let i = 0, j = 0; i <= n; i++) {
    const s = i * ds;
    while (j < cum.length - 2 && cum[j + 1] < s) j++;
    P.push(raw[j].clone().lerp(raw[j + 1], (s - cum[j]) / (cum[j + 1] - cum[j] || 1)));
  }
  for (let k = 0; k < 3; k++) {
    const o = P.map((p) => p.clone());
    for (let i = 3; i < n - 3; i++) P[i].copy(o[i]).multiplyScalar(0.5).addScaledVector(o[i - 3], 0.25).addScaledVector(o[i + 3], 0.25);
  }
  const at = <T,>(A: T[], i: number) => A[Math.max(0, Math.min(n, i))];
  const T = P.map((_, i) => at(P, i + 5).clone().sub(at(P, i - 5)).normalize());
  let v: number[] = [];
  const roll = (rub: number) => {
    let e = v0 * v0;
    v = P.map((p, i) => {
      if (i) e = Math.max(slowest * slowest, e * (1 - 2 * rub * ds) + ((2 * g * 5) / 7) * (P[i - 1].y - p.y));
      return Math.sqrt(e);
    });
    return v[n];
  };
  roll(drag);
  if (finish) {
    let a = 0, b = 0.06;
    for (let i = 0; i < 24; i++) {
      const m = (a + b) / 2;
      if (roll(m) > finish) a = m;
      else b = m;
    }
  }
  const tm = [t0];
  for (let i = 1; i <= n; i++) tm.push(tm[i - 1] + (ds * 2) / (v[i] + v[i - 1]));
  let N = P.map((_, i) => {
    const a = at(T, i + 8).clone().sub(at(T, i - 8)).multiplyScalar((bank * v[i] * v[i]) / (16 * ds));
    a.y += g * 0.8;
    return a.addScaledVector(T[i], -a.dot(T[i])).normalize();
  });
  for (let k = 0; k < 4; k++) {
    const o = N;
    N = o.map((_, i) => {
      const a = new Vector3();
      for (let q = -8; q <= 8; q += 2) a.add(at(o, i + q));
      return a.addScaledVector(T[i], -a.dot(T[i])).normalize();
    });
  }
  const B = N.map((x, i) => new Vector3().crossVectors(T[i], x));
  const find = (t: number) => {
    let a = 0, b = n;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (tm[m] <= t) a = m;
      else b = m;
    }
    return a + Math.max(0, Math.min(1, (t - tm[a]) / (tm[b] - tm[a])));
  };
  /** Added to `aWhen`: a track that was timed from nought needs the moment the ball gets on. */
  let since = 0;
  return {
    P, T, N, B, v, n, ds, L,
    boarded(t: number) {
      since = t - t0;
    },
    end: tm[n],
    pos(t: number, out = new Vector3()) {
      const x = find(t), i = Math.min(n - 1, Math.floor(x));
      return out.copy(P[i]).lerp(P[i + 1], x - i);
    },
    /** The time the ball first gets somewhere. */
    when(test: (p: Vector3, i: number) => boolean) {
      for (let i = 0; i <= n; i++) if (test(P[i], i)) return tm[i];
      return tm[n];
    },
    /** One rail, `off` to the side of the ball and `drop` below it. `aWhen` is the time the ball passes each part. */
    rail(off: number, drop: number, radius: number, sides = 8, every = 3, from = 0, to = n) {
      const pos: number[] = [], nor: number[] = [], when: number[] = [], idx: number[] = [], m = Math.floor((to - from) / every), c = new Vector3(), d = new Vector3();
      for (let i = 0; i <= m; i++) {
        const q = i === m ? to : from + i * every;
        c.copy(P[q]).addScaledVector(B[q], off).addScaledVector(N[q], -drop);
        for (let k = 0; k <= sides; k++) {
          const a = (k / sides) * Math.PI * 2;
          d.copy(N[q]).multiplyScalar(Math.sin(a)).addScaledVector(B[q], Math.cos(a));
          pos.push(c.x + d.x * radius, c.y + d.y * radius, c.z + d.z * radius);
          nor.push(d.x, d.y, d.z);
          when.push(tm[q] + since);
        }
      }
      for (let i = 0; i < m; i++)
        for (let k = 0; k < sides; k++) {
          const a = i * (sides + 1) + k, b = a + sides + 1;
          idx.push(a, a + 1, b, a + 1, b + 1, b);
        }
      const geo = new BufferGeometry();
      geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
      geo.setAttribute("normal", new Float32BufferAttribute(nor, 3));
      geo.setAttribute("aWhen", new Float32BufferAttribute(when, 1));
      geo.setIndex(idx);
      return geo;
    },
  };
}
