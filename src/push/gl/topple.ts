/**
 * A row of dominoes falling, worked out exactly: each one's angle is set by touching the next, so none passes through
 * another. phi(k, w) is the lean from upright; w is the time since it was hit, counted in the time the wave takes to
 * cross one gap; k is how many dominoes stand after it (0 is the last one, which falls flat).
 */
export function topple({ h = 1, t, s, rows = 10, span = 16, res = 256 }: { h?: number; t: number; s: number; rows?: number; span?: number; res?: number }) {
  const next = (psi: number) => psi + Math.asin((s * Math.cos(psi) - t) / h);
  const touch = Math.asin((s - t) / h);
  const rest = Math.acos(t / s);
  const c = (next(1e-4) - next(0)) / 1e-4;
  const a = 2 / (1 + c);
  const base = (u: number) => touch * (a * u + (1 - a) * u * u);

  // The last one has nothing to lean on: it falls flat and bounces a little.
  const n = 4000, dt = span / n, free = new Float32Array(n + 1);
  const pull = Math.max((2 * (1 - a) * touch) / Math.sin(touch * 0.6), 0.12);
  let x = touch, v = touch * (2 - a);
  for (let i = 0; i <= n; i++) {
    const w = i * dt;
    if (w <= 1) {
      free[i] = base(w);
      continue;
    }
    v += pull * Math.sin(x) * dt;
    x += v * dt;
    if (x > Math.PI / 2) {
      x = Math.PI / 2;
      v = -v * 0.22;
      if (Math.abs(v) < 0.03) v = 0;
    }
    free[i] = x;
  }
  const fns: ((w: number) => number)[] = [(w) => free[Math.max(0, Math.min(n, Math.round(w / dt)))]];
  for (let k = 1; k < rows; k++) {
    const after = fns[k - 1];
    fns.push((w) => (w <= 0 ? 0 : w <= 1 ? base(w) : next(after(w - 1))));
  }
  const table = new Float32Array(res * rows);
  for (let k = 0; k < rows; k++) for (let i = 0; i < res; i++) table[k * res + i] = fns[k]((i / res) * span);
  const phi = (k: number, w: number) => {
    if (w <= 0) return 0;
    const q = Math.min(rows - 1, k) * res, at = Math.min(res - 1.001, (w / span) * res), i = Math.floor(at);
    return table[q + i] + (table[q + i + 1] - table[q + i]) * (at - i);
  };
  return { phi, rest, touch };
}
