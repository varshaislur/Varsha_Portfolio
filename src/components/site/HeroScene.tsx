"use client";

import { useEffect, useRef, useState } from "react";

type V3 = [number, number, number];

/** Deterministic PRNG so the structure is identical on every load. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildGeometry(density: number) {
  const rand = mulberry32(7);
  const nodes: V3[] = [];
  const shell = Math.round(78 * density);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < shell; i++) {
    const y = 1 - (i / (shell - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = golden * i;
    const k = 0.94 + rand() * 0.16;
    nodes.push([Math.cos(th) * r * k, y * k, Math.sin(th) * r * k]);
  }
  const core = Math.round(16 * density);
  for (let i = 0; i < core; i++) {
    const y = 1 - (i / (core - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = golden * i * 1.7;
    nodes.push([Math.cos(th) * r * 0.42, y * 0.42, Math.sin(th) * r * 0.42]);
  }

  const edges: [number, number][] = [];
  const seen = new Set<string>();
  nodes.forEach((a, i) => {
    nodes
      .map((b, j) => [j, (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2] as [number, number])
      .filter(([j]) => j !== i)
      .sort((p, q) => p[1] - q[1])
      .slice(0, 3)
      .forEach(([j]) => {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (!seen.has(key)) {
          seen.add(key);
          edges.push([i, j]);
        }
      });
  });

  const dust: V3[] = Array.from({ length: Math.round(110 * density) }, () => [
    (rand() - 0.5) * 5,
    (rand() - 0.5) * 4,
    (rand() - 0.5) * 4,
  ]);

  const pulses = Array.from({ length: 7 }, () => ({
    edge: Math.floor(rand() * edges.length),
    t: rand(),
    speed: 0.25 + rand() * 0.35,
  }));

  return { nodes, edges, dust, pulses };
}

function makeSprite(rgb: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(24, 22, 1, 32, 32, 30);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.16, `rgba(${rgb},1)`);
  grad.addColorStop(0.34, `rgba(${rgb},0.55)`);
  grad.addColorStop(0.6, `rgba(${rgb},0.1)`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return c;
}

const rotate = (p: V3, cy: number, sy: number, cx: number, sx: number): V3 => {
  const x1 = p[0] * cy + p[2] * sy;
  const z1 = -p[0] * sy + p[2] * cy;
  return [x1, p[1] * cx - z1 * sx, p[1] * sx + z1 * cx];
};

/** Lighter lattice on phones and low-core machines. Reads window, so only call it on the client. */
function pickDensity() {
  if (window.matchMedia("(max-width: 767px)").matches) return 0.6;
  return (navigator.hardwareConcurrency ?? 8) <= 4 ? 0.75 : 1;
}

/**
 * A translucent neural lattice that follows the pointer.
 * Dependency-free canvas renderer: pauses when off-screen, hidden, or reduced-motion.
 */
export default function HeroScene({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Hero loads this component with ssr: false, so the initializer always runs in the browser.
  const [density] = useState(pickDensity);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const geo = buildGeometry(density);
    const sprites = {
      blue: makeSprite("150,105,255"),
      cyan: makeSprite("46,230,197"),
      violet: makeSprite("160,132,255"),
    };
    const spriteFor = (i: number) => (i % 7 === 0 ? sprites.violet : i % 3 === 0 ? sprites.cyan : sprites.blue);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(pointer: fine)").matches;

    let w = 0, h = 0, dpr = 1;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    let visible = true;
    let raf = 0;
    let last = performance.now();
    let time = 0;

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      w = r.width;
      h = r.height;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      if (reduced) draw();
    };

    const onMove = (e: PointerEvent) => {
      if (!fine) return;
      mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    function draw() {
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx!.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2;
      const size = Math.min(w, h);
      const camZ = 3.6;
      const scale = size * 0.4;

      const yaw = time * 0.14 + mouse.x * 0.7;
      const pitch = 0.28 + mouse.y * 0.35;
      const cyaw = Math.cos(yaw), syaw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);

      const proj = (p: V3) => {
        const q = rotate(p, cyaw, syaw, cp, sp);
        const s = camZ / (camZ - q[2]);
        return { x: cx + q[0] * s * scale, y: cy - q[1] * s * scale, z: q[2], s };
      };

      // dust (parallax: moves opposite to the lattice)
      const dyaw = -time * 0.03 - mouse.x * 0.2;
      const dcy = Math.cos(dyaw), dsy = Math.sin(dyaw);
      for (const d of geo.dust) {
        const q = rotate(d, dcy, dsy, 1, 0);
        const s = camZ / (camZ - q[2]);
        const a = Math.max(0.05, Math.min(0.45, (q[2] + 2) / 5));
        ctx!.globalAlpha = a * 0.7;
        ctx!.fillStyle = "#b9a2ff";
        ctx!.fillRect(cx + q[0] * s * scale * 0.9, cy - q[1] * s * scale * 0.9, 1.2, 1.2);
      }

      const pts = geo.nodes.map(proj);

      // orbit rings
      for (const [tilt, rad, alpha] of [[1.15, 1.42, 0.55], [-0.55, 1.62, 0.35]] as const) {
        ctx!.beginPath();
        for (let i = 0; i <= 90; i++) {
          const a = (i / 90) * Math.PI * 2;
          const p = proj([Math.cos(a) * rad, Math.sin(a) * rad * Math.sin(tilt) * 0.5, Math.sin(a) * rad * Math.cos(tilt)]);
          if (i) ctx!.lineTo(p.x, p.y);
          else ctx!.moveTo(p.x, p.y);
        }
        ctx!.globalAlpha = alpha;
        ctx!.strokeStyle = "#8b5cff";
        ctx!.lineWidth = 1;
        ctx!.setLineDash([3, 8]);
        ctx!.stroke();
        ctx!.setLineDash([]);
      }

      // edges
      ctx!.lineWidth = 1;
      for (const [i, j] of geo.edges) {
        const a = pts[i], b = pts[j];
        const depth = Math.max(0, Math.min(1, ((a.z + b.z) / 2 + 1.1) / 2.2));
        ctx!.globalAlpha = 0.12 + depth * 0.6;
        ctx!.strokeStyle = depth > 0.55 ? "#bda8ff" : "#6a4fc0";
        ctx!.beginPath();
        ctx!.moveTo(a.x, a.y);
        ctx!.lineTo(b.x, b.y);
        ctx!.stroke();
      }

      // nodes, far to near
      const order = pts.map((_, i) => i).sort((p, q) => pts[p].z - pts[q].z);
      for (const i of order) {
        const p = pts[i];
        const depth = Math.max(0, Math.min(1, (p.z + 1.1) / 2.2));
        const core = i >= pts.length - Math.round(16 * density);
        const r = size * (core ? 0.014 : 0.021) * p.s * (0.7 + depth * 0.6);
        ctx!.globalAlpha = 0.25 + depth * 0.75;
        ctx!.drawImage(spriteFor(i), p.x - r, p.y - r, r * 2, r * 2);
      }

      // pulses travelling along edges
      for (const pu of geo.pulses) {
        const [i, j] = geo.edges[pu.edge];
        const a = pts[i], b = pts[j];
        const r = size * 0.03;
        ctx!.globalAlpha = 1;
        ctx!.drawImage(sprites.cyan, a.x + (b.x - a.x) * pu.t - r, a.y + (b.y - a.y) * pu.t - r, r * 2, r * 2);
      }
      ctx!.globalAlpha = 1;
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      for (const pu of geo.pulses) {
        pu.t += dt * pu.speed;
        if (pu.t >= 1) {
          pu.t = 0;
          pu.edge = Math.floor(Math.random() * geo.edges.length);
        }
      }
      draw();
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (reduced || raf || !visible || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(canvas);
    const onVis = () => {
      if (document.hidden) stop();
      else start();
    };

    resize();
    draw();
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("visibilitychange", onVis);
    start();

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [density]);

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
}
