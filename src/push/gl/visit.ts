import * as THREE from "three";
import { next as after, projectAt } from "../worlds";
import { onReplay } from "../store";
import { journey } from "./camera";
import type { Lamp } from "./chapter";
import type { Show } from "./host";
import { breathe, isTall, SUNNY, type House } from "./house";
import { clamp } from "./maths";
import { play, roller } from "./score";
import { colour, shared } from "./set";
import { slabOf } from "./worlds/next";
import type { Scene, World } from "./worlds/scene";

const PACE = 1.22; // the same as the run, so things weigh the same everywhere
/** Every project's own play, downloaded when somebody goes there. */
const plays: Record<string, () => Promise<{ default: World }>> = {
  educare: () => import("./worlds/educare"),
  "inventory-system": () => import("./worlds/inventory"),
  gitlytics: () => import("./worlds/gitlytics"),
  mindlink: () => import("./worlds/mindlink"),
  musicspace: () => import("./worlds/musicspace"),
  shopcart: () => import("./worlds/shopcart"),
  unhinged: () => import("./worlds/unhinged"),
  unisphere: () => import("./worlds/unisphere"),
};
/** Starts the download while the picture is still on its way there. */
export const fetchWorld = (path: string) => plays[path]?.();

declare global {
  interface Window {
    /** Only there with ?film or ?check, like __push. */
    __world?: { draw(part: number, t: number, dark: number): void; state(): { part: number; t: number[]; ends: (number | undefined)[]; drawn: number; dark: boolean }; ends(): Promise<number[]>; fps(): number };
  }
}

interface Part {
  slot: HTMLElement;
  make: (tall: boolean) => Scene;
  scene?: Scene;
  camera?: ReturnType<typeof journey>;
  top: number;
  t: number;
  rate: number;
  /** 1 while it plays, -1 while it is wound back, 0 at rest. */
  way: 1 | 0 | -1;
  begun: boolean;
}

/** A project page: three scenes, each with its own clock, and one canvas that moves to whichever is on the screen. */
export async function visit(house: House, name: string): Promise<Show> {
  const { st, canvas, still, ball } = house, html = document.documentElement, { film, check } = house.script;
  const project = projectAt(name), next = after(name), world = (await plays[name]()).default;
  const paint = (p: typeof project) => ({ day: colour(p.colour), night: colour(p.night), sky: [colour(p.sky[0]), colour(p.sky[1])] });
  const here = paint(project), there = paint(next);
  const makers: Record<string, (tall: boolean) => Scene> = { story: world.story, closer: world.closer, next: (t) => slabOf(next, t) };
  const parts: Part[] = [...document.querySelectorAll<HTMLElement>("[data-scene]")].map((slot) => ({ slot, make: makers[slot.dataset.scene!], top: 0, t: 0, rate: 0, way: 0, begun: false }));
  let tall = isTall(), on = -1, live = false, dirty = 2, tailing = false;

  // ---------- which scene is on the screen ----------
  const H = () => canvas.clientHeight || innerHeight;
  function measure() {
    parts.forEach((p) => (p.top = p.slot.getBoundingClientRect().top + scrollY));
    if (on >= 0) canvas.style.setProperty("--at", `${parts[on].top}px`);
  }
  /** How much of a part can be seen, from 0 to 1. */
  const shown = (p: Part) => clamp((Math.min(scrollY + innerHeight, p.top + H()) - Math.max(scrollY, p.top)) / innerHeight);
  const nearest = () => parts.reduce((best, p, i) => (shown(p) > (best < 0 ? 0 : shown(parts[best])) ? i : best), -1);
  function moveTo(i: number) {
    on = i;
    if (i < 0) return;
    canvas.style.setProperty("--at", `${parts[i].top}px`);
    st.cut();
    dirty = 2;
  }

  // ---------- building ----------
  let building = false;
  function build(p: Part) {
    p.scene = p.make(tall);
    p.camera = journey([p.scene], tall, false);
    p.scene.root.visible = false;
    p.scene.set(0);
    house.scene.add(p.scene.root);
  }
  /** Makes a scene ready to be seen, without holding up the page for longer than building it takes. */
  async function ready(p: Part) {
    building = true;
    await breathe();
    build(p);
    await house.prepare(p.scene!.root);
    if (p.scene) house.warm(p.scene.root);
    house.rested();
    building = false;
    dirty = 2;
  }
  function rebuild() {
    for (const p of parts) {
      if (!p.scene) continue;
      const share = p.t / p.scene.END;
      house.scene.remove(p.scene.root);
      p.scene.dispose();
      build(p);
      p.t = clamp(share) * p.scene.END;
    }
  }

  // ---------- one picture ----------
  const pos = ball.mesh.position, glowing = colour("#ff6f4d");
  let heard = { p: parts[0], t: 0 };
  const roll = roller();
  function draw(p: Part, time: number, dt: number) {
    const s = p.scene!, t = p.t;
    for (const q of parts) if (q.scene) q.scene.root.visible = q === p;
    const lamps: Lamp[] = [...s.lamps];
    // Not while it is still waiting outside the picture, where its shadow would show.
    ball.mesh.visible = !!s.tape && t > s.tape.start;
    if (s.tape && ball.mesh.visible) {
      s.tape.at(t, pos, ball.mesh.quaternion);
      ball.floor.set(0, 1e6);
      lamps.unshift({ x: pos.x, y: 0, z: pos.z - 1.5, colour: glowing, glow: { value: 1.6 * clamp(1.15 - pos.y / 9) }, first: true });
    }
    s.set(t);
    if (heard.p === p) play(s.score, heard.t, t);
    heard = { p, t };
    roll(pos, dt, ball.mesh.visible && p.way !== 0);
    shared.uNow.value = t;
    shared.uDayA.value.copy(here.day);
    shared.uNightA.value.copy(here.night);
    shared.uSkyA.value = here.sky;
    const to = s.landing ? there : here, u = s.landing ? t - s.landing.t : -1;
    shared.uDayB.value.copy(to.day);
    shared.uNightB.value.copy(to.night);
    shared.uSkyB.value = to.sky;
    shared.uRing.value.set(s.landing?.x ?? 0, s.landing?.z ?? 0, u <= 0 ? -5 : 10 * u + 62 * u * u);
    house.paint({ shot: p.camera!(t, st.camera.aspect), turn: SUNNY, lamps, seen: s.seen ?? [], mirror: { y: 0, k: 1 }, grade: 0.85 }, time, dt);
  }

  // ---------- loose pieces sway where the pointer passes ----------
  const speed = new WeakMap<object, [number, number]>(), at = new THREE.Vector3(), hand = { x: 0, y: 0, dx: 0, dy: 0, tap: 0 };
  function sway(p: Part, dt: number) {
    const all = p.scene?.loose;
    if (!all || still.matches) return false;
    const { x, y, dx, dy, tap } = hand, pushed = tap || Math.abs(dx) + Math.abs(dy) > 1e-4, wide = st.camera.aspect;
    let moving = false;
    for (const l of all) {
      const v = speed.get(l) ?? [0, 0];
      if (!pushed && !v[0] && !v[1] && !l.x && !l.z) continue;
      if (pushed) {
        at.copy(l.at).project(st.camera);
        const ax = (at.x - x) * wide, ay = at.y - y, near = Math.exp(-(ax * ax + ay * ay) / 0.07) * (l.give ?? 1);
        v[0] += clamp(dx * wide * 14, -2.2, 2.2) * near + tap * Math.sign(ax || 1) * near;
        v[1] += clamp(-dy * 14, -2.2, 2.2) * near - tap * 0.6 * near;
      }
      for (let k = 0; k < 2; k++) {
        const c = k ? "z" : "x";
        v[k] += (-150 * l[c] - 3.4 * v[k]) * dt;
        l[c] = clamp(l[c] + v[k] * dt, -0.2, 0.2);
      }
      if (Math.abs(l.x) + Math.abs(l.z) + (Math.abs(v[0]) + Math.abs(v[1])) * 0.05 < 4e-4) l.x = l.z = v[0] = v[1] = 0;
      else moving = true;
      speed.set(l, v);
    }
    hand.dx = hand.dy = hand.tap = 0;
    return moving;
  }

  // ---------- the clock ----------
  let id = 0, before = 0, moved = false, rests = 0, out: (() => void) | undefined;
  function run(p: Part, dt: number) {
    const s = p.scene!, end = out && s.OVER ? s.OVER : s.END;
    if (still.matches && !out) {
      if (p.t !== s.END) dirty = 2;
      p.t = s.END;
      p.way = 0;
      p.begun = true;
      return;
    }
    if (!p.begun && shown(p) > 0.5) {
      p.begun = true;
      p.way = 1;
    }
    if (!p.way) return;
    // Back to the start like a film rewinding, then forwards at its own speed.
    const to = p.way > 0 ? PACE * (!out ? 1 : p.t < s.END ? 4 : 1.7) : -Math.min(s.END / 0.75, 0.6 + p.t * 5);
    p.rate += (to - p.rate) * (1 - Math.exp(-dt * (p.way > 0 ? 9 : 6)));
    p.t = clamp(p.t + p.rate * dt, 0, end);
    dirty = 2;
    if (p.way < 0 && p.t <= 0) {
      p.way = 1;
      p.rate = 0;
    } else if (p.way > 0 && p.t >= end) {
      p.way = 0;
      p.rate = 0;
      out?.();
    }
    p.slot.toggleAttribute("data-rest", !p.way);
  }
  function tick(now: number) {
    if (!live) return;
    id = requestAnimationFrame(tick);
    const raw = now - before, dt = clamp(raw / 1000, 0.001, 0.05);
    before = now;
    const best = nearest();
    if (best !== on && best >= 0) moveTo(best);
    const p = best < 0 ? undefined : parts[on];
    if (!p) house.settle();
    // The part on the screen first. The others once nothing is moving, so that nobody notices.
    rests = p && (p.way || dirty > 0) ? 0 : rests + dt;
    const missing = p && !p.scene ? p : rests > 0.35 ? parts.find((q) => !q.scene) : undefined;
    if (missing && !building) void ready(missing);
    const bare = !p || !p.scene || (building && missing === p);
    if (p) canvas.toggleAttribute("data-cut", bare);
    if (bare) {
      if (!p) house.words(tall);
      moved = false;
      return;
    }
    run(p, dt);
    if (house.spread(dt)) dirty = 2;
    if (sway(p, dt)) dirty = Math.max(dirty, 1);
    if (house.follow(dt)) dirty = Math.max(dirty, 1);
    if (dirty <= 0) {
      moved = false;
      return;
    }
    dirty--;
    draw(p, now / 1000, dt);
    house.words(tall);
    if (moved && raw < 250) house.judge(raw);
    moved = true;
  }

  // ---------- what the visitor does ----------
  const off = new AbortController(), o = { signal: off.signal, passive: true };
  const place = (e: PointerEvent) => {
    const x = (e.clientX / innerWidth) * 2 - 1, y = 1 - ((e.clientY + scrollY - (parts[on]?.top ?? 0)) / H()) * 2;
    return { x, y };
  };
  addEventListener("pointermove", (e) => {
    if (!live || on < 0) return;
    const { x, y } = place(e);
    if (tailing) {
      hand.dx += x - hand.x;
      hand.dy += y - hand.y;
    }
    hand.x = x;
    hand.y = y;
    tailing = true;
  }, o);
  addEventListener("pointerdown", (e) => {
    if (!live || on < 0) return;
    Object.assign(hand, place(e), { tap: 1.5 });
    tailing = false;
  }, o);
  document.addEventListener("pointerleave", () => (tailing = false), o);
  const resized = () => {
    if (!live) return;
    if (isTall() !== tall) {
      tall = !tall;
      rebuild();
    }
    st.resize();
    measure();
    st.cut();
    dirty = 3;
  };
  addEventListener("resize", resized, o);
  document.addEventListener("visibilitychange", () => {
    before = performance.now();
    house.rested();
    dirty = 3;
  }, o);
  // Pictures and fonts that arrive late can move everything under them.
  const grown = new ResizeObserver(() => live && measure());
  grown.observe(document.body);
  const offReplay = onReplay(() => {
    const p = parts[0];
    if (p.scene && !still.matches) p.way = p.t > 0.05 ? -1 : 1;
  });

  measure();
  const first = Math.max(0, nearest());
  // The ball comes late in some stories. Ready it now, or the picture would stop for a moment when it does.
  await house.prepare(ball.mesh);
  house.warm(ball.mesh);
  await ready(parts[first]);
  if (film || check) {
    window.__world = {
      draw(i, t, dark) {
        house.light.inside = !!dark;
        house.light.wave = 1;
        if (i !== on) moveTo(i);
        parts[i].t = t;
        parts.forEach((p) => p.scene?.loose?.forEach((l) => (l.x = l.z = 0)));
        draw(parts[i], t, 1 / 60);
        house.words(tall);
      },
      state: () => ({ part: on, t: parts.map((p) => p.t), ends: parts.map((p) => p.scene?.END), drawn: house.drawn, dark: house.isDark() }),
      async ends() {
        for (const p of parts) if (!p.scene) await ready(p);
        return parts.map((p) => p.scene!.OVER ?? p.scene!.END);
      },
      fps: () => 1000 / house.mean,
    };
  }

  const leads = (to: string) => to === next.path && !!parts[on]?.scene?.OVER && shown(parts[on]) > 0.4 && !still.matches;
  return {
    leads,
    async leave(to) {
      const p = parts[on];
      if (leads(to)) {
        await new Promise<void>((done) => {
          out = done;
          p.begun = true;
          p.way = 1;
        });
      }
      live = false;
      cancelAnimationFrame(id);
    },
    pause() {
      live = false;
      out = undefined;
      cancelAnimationFrame(id);
      parts.forEach((p) => p.scene && (p.scene.root.visible = false));
      delete canvas.dataset.flow;
    },
    resume() {
      canvas.dataset.flow = "";
      st.resize();
      measure();
      moveTo(first);
      house.rested();
      moved = false;
      dirty = 3;
      live = true;
      html.dataset.ready = "";
      if (film) return;
      if (still.matches) parts[first].t = parts[first].scene!.END;
      draw(parts[first], 0, 1 / 60);
      house.words(tall);
      before = performance.now();
      id = requestAnimationFrame(tick);
    },
    dispose() {
      live = false;
      off.abort();
      grown.disconnect();
      offReplay();
      cancelAnimationFrame(id);
      for (const p of parts) {
        if (!p.scene) continue;
        house.scene.remove(p.scene.root);
        p.scene.dispose();
      }
      delete window.__world;
    },
  };
}
