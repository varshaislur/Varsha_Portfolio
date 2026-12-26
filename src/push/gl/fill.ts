import * as THREE from "three";
import { contains } from "./parts";

/**
 * Gets a shape ready to be filled with balls of radius `r`, seen from above. The balls start on a grid, then push each
 * other apart and away from the edge until they lie as loosely as if they had been poured in.
 */
export function basin(shapes: THREE.Shape[], r: number) {
  const loops = shapes.flatMap((s) => [s.getPoints(8), ...s.holes.map((h) => h.getPoints(8))]);
  const all = loops.flat(), x0 = Math.min(...all.map((p) => p.x)) - r, y0 = Math.min(...all.map((p) => p.y)) - r, x1 = Math.max(...all.map((p) => p.x)) + r, y1 = Math.max(...all.map((p) => p.y)) + r;
  // How far every spot on a grid is from the edge: below zero inside.
  const cell = r * 0.7, nx = Math.ceil((x1 - x0) / cell) + 1, ny = Math.ceil((y1 - y0) / cell) + 1, far = new Float32Array(nx * ny), q = new THREE.Vector2();
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      q.set(x0 + i * cell, y0 + j * cell);
      let d = 1e9, odd = false;
      for (const l of loops) {
        if (contains(l, q)) odd = !odd;
        for (let k = 0, m = l.length - 1; k < l.length; m = k++) {
          const ax = l[m].x, ay = l[m].y, bx = l[k].x - ax, by = l[k].y - ay, px = q.x - ax, py = q.y - ay, u = Math.max(0, Math.min(1, (px * bx + py * by) / (bx * bx + by * by || 1)));
          d = Math.min(d, (px - bx * u) ** 2 + (py - by * u) ** 2);
        }
      }
      far[j * nx + i] = odd ? -Math.sqrt(d) : Math.sqrt(d);
    }
  const edge = (x: number, y: number) => {
    const u = Math.max(0, Math.min(nx - 1.001, (x - x0) / cell)), v = Math.max(0, Math.min(ny - 1.001, (y - y0) / cell)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * nx + i;
    return (far[k] * (1 - a) + far[k + 1] * a) * (1 - b) + (far[k + nx] * (1 - a) + far[k + nx + 1] * a) * b;
  };

  return (rand: () => number) => {
    const X: number[] = [], Y: number[] = [], gap = r * 2.04;
    for (let y = y0, row = 0; y < y1; y += gap * 0.88, row++)
      for (let x = x0 + (row % 2) * gap * 0.5; x < x1; x += gap)
        if (edge(x, y) < -r * 0.55) {
          X.push(x + (rand() - 0.5) * r * 0.5);
          Y.push(y + (rand() - 0.5) * r * 0.5);
        }
    const n = X.length, wide = Math.ceil((x1 - x0) / gap) + 1, high = Math.ceil((y1 - y0) / gap) + 1, head = new Int32Array(wide * high), next = new Int32Array(n);
    const spot = (i: number) => Math.max(0, Math.min(high - 1, Math.floor((Y[i] - y0) / gap))) * wide + Math.max(0, Math.min(wide - 1, Math.floor((X[i] - x0) / gap)));
    for (let turn = 0; turn < 26; turn++) {
      head.fill(-1);
      for (let i = 0; i < n; i++) {
        const c = spot(i);
        next[i] = head[c];
        head[c] = i;
      }
      for (let i = 0; i < n; i++) {
        const c = spot(i), cx = c % wide, cy = (c - cx) / wide;
        for (let v = Math.max(0, cy - 1); v <= Math.min(high - 1, cy + 1); v++)
          for (let u = Math.max(0, cx - 1); u <= Math.min(wide - 1, cx + 1); u++)
            for (let k = head[v * wide + u]; k >= 0; k = next[k]) {
              if (k <= i) continue;
              const dx = X[k] - X[i], dy = Y[k] - Y[i], d = Math.hypot(dx, dy);
              if (d >= gap || d < 1e-6) continue;
              const push = ((gap - d) / d) * 0.42;
              X[i] -= dx * push;
              Y[i] -= dy * push;
              X[k] += dx * push;
              Y[k] += dy * push;
            }
        const over = edge(X[i], Y[i]) + r;
        if (over <= 0) continue;
        const e = r * 0.5, gx = edge(X[i] + e, Y[i]) - edge(X[i] - e, Y[i]), gy = edge(X[i], Y[i] + e) - edge(X[i], Y[i] - e), l = Math.hypot(gx, gy) || 1;
        X[i] -= (gx / l) * over;
        Y[i] -= (gy / l) * over;
      }
    }
    return X.map((x, i) => [x, Y[i]] as const);
  };
}
