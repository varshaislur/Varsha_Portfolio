import * as THREE from "three";
import { stops, work } from "../content";
import { isWatching, onJump, onThemeChange as onChange, onUndo, setStop, setWatching } from "../store";
import { journey } from "./camera";
import { isTall, type House } from "./house";
import type { Show } from "./host";
import { aim, clamp, mix, step } from "./maths";
import { TABLE } from "./name";
import { play, roller } from "./score";
import type { Quality } from "./stage";
import { buildWorld, STOPS, type World } from "./world";

const PACE = 1.22; // the reaction runs a little quicker than its own clock, which makes the toys feel small
const REWIND = 3.4;
const UNDO = 21; // the whole run backwards, in about six seconds
const NUDGE = 0.05; // how much of a screen has to be scrolled before the next push starts
const DIVE = 0.95; // seconds to fall into a slab

declare global {
  interface Window {
    /** Only there with ?film (the scripts place the reaction themselves) or ?check (it runs, and they watch). */
    __push?: { draw(R: number, dark: number, wave?: number): void; state(): { R: number; want: number; dark: boolean; wave: number; drawn: number; built: number }; world: World; events: Record<string, number | Record<string, number>>; fps(): number; quality: Quality };
  }
}

/** Runs the page: turns scrolling into pushes, moves the camera, and keeps the picture smooth. */
export async function direct(house: House): Promise<Show> {
  const { st, canvas, quality, still, light } = house, html = document.documentElement;
  const { film, check } = house.script;
  const find = () => stops.map((x) => document.getElementById(x.id)), last = STOPS - 1;
  let sections = find();
  const page = () => scrollY / (sections[1]?.offsetTop || innerHeight);

  // ---------- state ----------
  let want = clamp(Math.round(page()), 0, last);
  const world = await buildWorld(house, isTall(), film ? last : Math.min(last, want + 1));
  let camera = journey(world.chapters, world.tall), warming = false;
  /** The moment each stop comes to rest, for the stops that have been built. */
  const rest = (i: number) => world.chapters[i].events.END;
  const built = () => world.chapters.length - (warming ? 1 : 0);
  want = clamp(Math.round(page()), 0, last);
  let R = want && want < built() ? rest(want) : 0, rate = 0;
  if (still.matches) R = rest(Math.min(want, built() - 1));
  let dirty = 3, seenScroll = scrollY, live = false;
  setStop(want);

  // ---------- one picture ----------
  /** Falling into a slab, on the way to its project, or climbing out again. */
  let dive: { i: number; u: number; to: 0 | 1; done(): void } | undefined;
  let heard = 0;
  const roll = roller();
  function draw(time: number, dt: number) {
    const shot = camera(R, st.camera.aspect), e = world.chapters[1]?.events, hole = world.chapters[want]?.dive;
    world.set(R);
    for (const c of world.chapters) if (c.root.visible) play(c.score, heard, R);
    heard = R;
    roll(world.ball.mesh.position, dt, rate !== 0);
    if (dive && hole) {
      const u = dive.u, k = u * u * (3 - 2 * u), to = hole.into(dive.i);
      shot.look.lerp(to.look, step(0, 0.8, u));
      shot.pos.lerp(to.pos, k * k * (1.6 - 0.6 * k));
      shot.fov = mix(shot.fov, to.fov, k);
    }
    // The dark floor is a mirror: first the table, later the ground.
    const onTable = e ? 1 - step(e.START + 0.4, e.START + 1.1, R) : 1, onGround = e ? step(e.LAND - 0.2, e.LAND + 0.5, R) : 0;
    house.paint({
      shot, turn: world.turn(), lamps: world.lamps(), seen: world.seen(),
      focus: mix(shot.pos.distanceTo(world.first), shot.pos.distanceTo(shot.look), step(0.5, 1.8, R)),
      mirror: { y: onTable > 0 ? TABLE : 0, k: Math.max(onTable, onGround) },
    }, time, dt);
  }

  // ---------- words that belong under something ----------
  const still3 = new THREE.PerspectiveCamera(), foot = new THREE.Vector3();
  /** Lines words up with the things they belong to, as they stand when the stop is at rest. */
  function place() {
    st.resize();
    const w = innerWidth, h = innerHeight;
    world.chapters.forEach((c, i) => {
      if (!c.under) return;
      const shot = camera(c.events.END, w / h);
      still3.copy(st.camera);
      aim(still3, shot.pos, shot.look, shot.fov);
      const at = c.under.points.map((q) => {
        foot.copy(q).project(still3);
        return { x: ((foot.x + 1) * w) / 2, y: ((1 - foot.y) * h) / 2 };
      });
      sections[i]?.toggleAttribute("data-under", c.under.fits(at, w, h));
      sections[i]?.querySelectorAll<HTMLElement>("[data-thing]").forEach((x, k) => {
        x.style.setProperty("--x", `${at[k].x.toFixed(1)}px`);
        x.style.setProperty("--y", `${at[k].y.toFixed(1)}px`);
      });
    });
  }

  // ---------- which words are showing ----------
  function words() {
    house.words(world.tall);
    let now = 0;
    while (now + 1 < built() && R >= world.chapters[now + 1].events.LAND + 0.65) now++; // when the new colour has filled the picture
    if (html.dataset.stop !== stops[now].id) html.dataset.stop = stops[now].id;
    const e = world.chapters[want]?.events, open = e && !fade && !dive && R > e.SHOW && R < e.END + 0.7;
    sections.forEach((x, i) => x?.toggleAttribute("data-open", !!open && i === want));
    const count = world.chapters[want]?.count?.(R), counter = count === undefined ? null : sections[want]?.querySelector("[data-count]");
    if (counter && counter.textContent !== `${count}`) counter.textContent = `${count}`;
    html.dataset.ready = "";
  }

  // ---------- the clock ----------
  let id = 0, before = 0, moved = false, idle = 0, fade = 0, undoing = false, opened = false;
  /** Far-off stops are reached by a cut: the picture dips, and comes back just before that stop's colour lands. */
  function cut() {
    const at = world.leg(R), away = want - at;
    if (still.matches || (away < 2 && away > -2)) return false;
    const e = world.chapters[want > at ? want : want + 1].events;
    R = want > at ? Math.max(e.START, e.LAND - 0.5) : Math.min(R, e.LAND + 0.6);
    rate = 0;
    st.cut();
    return true;
  }
  function tick(now: number) {
    if (!live) return;
    id = requestAnimationFrame(tick);
    const raw = now - before, dt = clamp(raw / 1000, 0.001, 0.05);
    before = now;
    // The ball waits in its cup until the stop after next has been built.
    const reach = built() < STOPS ? Math.max(0, built() - 2) : last, goal = rest(Math.min(want, reach)), left = goal - R, at = world.leg(R), far = Math.abs(want - at) > 1 && !undoing;
    if (undoing && (want || left > -1e-3)) undoing = false;
    idle = Math.abs(left) < 1e-4 ? idle + dt : 0;
    if (watched && atRest() && idle > pause(want)) lead();
    // One stop at a time, while the picture is still or dipped. Without hurry, two ahead is enough.
    const hidden = fade > 0.2, short = built() < Math.min(STOPS, want + 2);
    if (!warming && !dive && built() < STOPS && (hidden ? short : idle > (want > reach ? 0 : 0.5) && built() < want + 3)) {
      world.grow();
      camera = journey(world.chapters, world.tall);
      const ready = () => {
        world.warm();
        place();
        st.cut();
        house.rested();
        moved = false;
        dirty = 2;
      };
      if (hidden) ready(); // nobody can see a pause while the picture is dipped
      else {
        warming = true;
        world.prepare().then(() => {
          warming = false;
          if (live) ready();
        });
      }
      idle = 0;
      house.rested();
      moved = false;
      return;
    }
    if (still.matches) R = goal;
    else if (fade || far) {
      canvas.dataset.cut = "";
      fade += dt;
      if (hidden) {
        cut();
        fade = 0;
        delete canvas.dataset.cut;
      }
      dirty = 2;
    } else if (Math.abs(left) > 1e-4) {
      // Ahead: at its own speed, quicker when the visitor is already further down. Back: like a film rewinding.
      const hurry = want > at && R < rest(at) - 0.4 ? 3 : 1;
      const speed = left > 0 ? PACE * hurry : -Math.min(undoing ? UNDO : REWIND, 0.35 + -left * (undoing ? 1.6 : 3));
      rate += (speed - rate) * (1 - Math.exp(-dt * (left > 0 ? 9 : undoing ? 1.8 : 5)));
      if (rate * left < 0) rate *= 0.6;
      R = left > 0 ? Math.min(goal, R + Math.max(rate, 0) * dt) : Math.max(goal, R + Math.min(rate, 0) * dt);
      dirty = 2;
    } else rate = 0;
    if (dive) {
      dive.u = clamp(dive.u + (dive.to ? dt : -dt) / DIVE);
      world.chapters[want].dive?.open(dive.i, step(0, 1, dive.u));
      dirty = 2;
      if (dive.u === dive.to) {
        dive.done();
        if (!dive.to) dive = undefined;
      }
    }
    if (house.spread(dt)) dirty = 2;
    if (reactTo(dt, now)) dirty = Math.max(dirty, 1);
    if (house.follow(dt)) dirty = Math.max(dirty, 1);
    if (dirty <= 0) {
      moved = false;
      return; // nothing has moved, so the last picture still stands
    }
    dirty--;
    draw(now / 1000, dt);
    words();
    if (moved && raw < 250) house.judge(raw);
    moved = true;
  }

  // ---------- playing by itself ----------
  let watched = false, awake: WakeLockSentinel | undefined;
  /** Long enough to read what a stop says, less the time it has been there already. */
  const reading = stops.map((_, i) => (sections[i]?.querySelector(".copy")?.textContent ?? "").split(/\s+/).length / 4.2);
  const pause = (i: number) => clamp(reading[i] - (rest(i) - world.chapters[i].events.SHOW) / PACE, i ? 1.1 : 0.4, 3.4);
  /** On to the next stop, and the page along with it. */
  function lead() {
    if (want === last) return setWatching(false);
    bound = want + 1;
    head(bound);
    scrollTo({ top: sections[want]?.offsetTop, behavior: "instant" });
  }
  const offWatch = onChange(() => {
    if (watched === isWatching()) return;
    watched = !watched;
    if (!watched) return void awake?.release().catch(() => {});
    // A phone would go dark half way through.
    navigator.wakeLock?.request("screen").then((lock) => {
      if (watched) awake = lock;
      else void lock.release();
    }).catch(() => {});
    if (!want) return;
    bound = 0;
    head(0);
    scrollTo({ top: 0, behavior: "instant" });
  });
  /** Whoever scrolls takes over. */
  const stopWatching = () => watched && setWatching(false);
  const onKey = (e: KeyboardEvent) => {
    const own = (e.target as Element).closest?.("a,button,dialog");
    if (e.key === "Escape" || (!own && [" ", "Home", "End", "PageUp", "PageDown", "ArrowUp", "ArrowDown"].includes(e.key))) stopWatching();
  };

  // ---------- what the visitor does ----------
  let resting: ReturnType<typeof setTimeout> | undefined, held = false, bound = -1;
  function head(to: number) {
    want = to;
    setStop(want);
    words();
    dirty = 2;
  }
  const offJump = onJump((to) => {
    bound = clamp(to, 0, last);
    if (bound !== want) head(bound);
  });
  // Only when every stop is there to run through. Otherwise it is an ordinary jump to the start.
  const offUndo = onUndo(() => (undoing = !still.matches && built() === STOPS && want === last));
  function settle() {
    clearTimeout(resting);
    if (!live || held || still.matches) return;
    const y = sections[want]?.offsetTop ?? 0;
    if (Math.abs(scrollY - y) > 2) scrollTo({ top: y, behavior: "smooth" });
  }
  function onScroll() {
    if (!live) return;
    const s = page(), down = scrollY > seenScroll;
    seenScroll = scrollY;
    if (bound >= 0 && Math.abs(s - bound) > 0.02) {
      // The page is on its way to a stop that was picked: the stops it passes do not count.
      clearTimeout(resting);
      resting = setTimeout(() => ((bound = -1), onScroll()), 260);
      return;
    }
    bound = -1;
    const next = clamp(down ? Math.ceil(s - NUDGE) : Math.floor(s + NUDGE), 0, last);
    if (down ? next > want : next < want) head(next);
    clearTimeout(resting);
    resting = setTimeout(settle, 170);
  }
  const onHold = (e: TouchEvent) => {
    held = e.touches.length > 0;
    if (!held && live) resting = setTimeout(settle, 170);
  };
  const onPointer = (e: PointerEvent) => {
    if (live && e.pointerType === "mouse") point(e);
  };

  // ---------- things that answer the pointer ----------
  const cast = new THREE.Raycaster(), spot = new THREE.Vector2();
  let said = "", over = -1, poked = -1, pokedAt = 0, busy = false;
  const atRest = () => !dive && want < built() && Math.abs(R - rest(want)) < 1e-3;
  /** The parts of the page that stand for things in the 3D, in the same order. */
  const twins = () => sections[want]?.querySelectorAll<HTMLElement>("[data-thing]") ?? [];
  function under(e: MouseEvent) {
    const touch = atRest() ? world.chapters[want].touch : undefined;
    said = "";
    if (!touch) return -1;
    cast.setFromCamera(spot.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), st.camera);
    const hit = cast.intersectObjects(touch.things, false)[0];
    if (!hit) return -1;
    said = touch.say?.(hit) ?? "";
    return touch.pick?.(hit) ?? touch.things.indexOf(hit.object);
  }
  /** Puts the line about the part under the pointer on the page. */
  function tell() {
    const x = sections[want]?.querySelector<HTMLElement>("[data-note]"), line = said || x?.dataset.note || "";
    if (x && x.textContent !== line) x.textContent = line;
  }
  function hover(i: number) {
    if (i === over) return;
    over = i;
    twins().forEach((x, k) => x.toggleAttribute("data-over", k === i));
    html.style.cursor = i < 0 ? "" : "pointer";
    dirty = 2;
  }
  function point(e: Event) {
    const from = e.target as Element, twin = from.closest?.("[data-thing]");
    if (twin) {
      said = "";
      hover([...twins()].indexOf(twin as HTMLElement));
    } else if (e instanceof MouseEvent) hover(from.closest?.("a,button,dialog") ? -1 : under(e));
    tell();
  }
  let finger = false;
  const onDown = (e: PointerEvent) => (finger = e.pointerType !== "mouse");
  const onClick = (e: MouseEvent) => {
    if (!live) return;
    if ((e.target as Element).closest?.("a,button,dialog")) return;
    const i = under(e), link = twins()[i]?.querySelector("a");
    tell();
    // There is no hovering with a finger: the first tap shows what a thing is, the second opens it.
    if (finger && (i < 0 || (link && i !== over))) return hover(i);
    if (i < 0) return;
    if (link) return link.click();
    hover(i);
    if (world.chapters[want].touch?.poke && !still.matches) {
      poked = i;
      pokedAt = performance.now();
    }
  };
  const onFocus = (e: FocusEvent) => live && point(e);
  const onBlur = () => live && hover(-1);
  /** Lets whatever is under the pointer answer. Returns true while something moves. */
  function reactTo(dt: number, now: number) {
    const touch = world.chapters[want]?.touch;
    if (!atRest()) {
      if (over >= 0) hover(-1);
      if (poked >= 0) poked = -1;
    }
    for (const c of world.chapters) if (c.touch && c.touch !== touch && c.root.visible) busy = c.touch.hover(-1, dt) || busy;
    busy = touch?.hover(still.matches ? -1 : over, dt) ?? false;
    if (poked >= 0 && touch?.poke) {
      if (touch.poke(poked, (now - pokedAt) / 1000)) busy = true;
      else poked = -1;
    }
    return busy;
  }
  const onResize = () => {
    if (!live) return;
    const was = world.chapters.map((c) => c.events.END), i = world.leg(R);
    if (world.layout(isTall())) {
      // The two layouts take different times: stay at the same point of the same stop.
      const from = i ? was[i - 1] : 0, start = i ? rest(i - 1) : 0;
      R = R >= was[i] ? rest(i) : mix(start, rest(i), clamp((R - from) / (was[i] - from)));
      camera = journey(world.chapters, world.tall);
      st.cut();
    }
    place();
    dirty = 3;
  };
  const onShow = () => (dirty = 2);
  const off = new AbortController(), on = { signal: off.signal, passive: true };
  addEventListener("scroll", onScroll, on);
  addEventListener("wheel", stopWatching, on);
  addEventListener("touchmove", stopWatching, on);
  addEventListener("keydown", onKey, on);
  addEventListener("touchstart", onHold, on);
  addEventListener("touchend", onHold, on);
  addEventListener("touchcancel", onHold, on);
  addEventListener("pointermove", onPointer, on);
  addEventListener("pointerdown", onDown, on);
  addEventListener("click", onClick, on);
  addEventListener("focusin", onFocus, on);
  addEventListener("focusout", onBlur, on);
  addEventListener("resize", onResize, on);
  document.addEventListener("visibilitychange", onShow, on);
  still.addEventListener("change", onShow, on);

  // Get every shader ready before the first picture, so the start does not stutter.
  place();
  world.chapters.forEach((c) => (c.root.visible = true));
  await st.renderer.compileAsync(st.scene, st.camera);
  if (film || check) {
    window.__push = {
      world, quality,
      get events() {
        return {
        ...world.chapters[0].events, NAME: rest(0), ...world.chapters[1]?.events,
        ...Object.fromEntries(world.chapters.map((c, i) => [stops[i].id, c.events])),
        };
      },
      fps: () => 1000 / house.mean,
      state: () => ({ R, want, dark: house.isDark(), wave: light.wave, drawn: house.drawn, built: built() }),
      draw(r, night, spread = 1) {
        R = r;
        light.inside = !!night;
        light.wave = spread;
        want = world.leg(r);
        setStop(want);
        draw(r, 1 / 60);
        words();
      },
    };
  }

  const slab = (path: string) => work.findIndex((w) => w.path === path);
  const leads = (to: string) => slab(to) >= 0 && !!world.chapters[want]?.dive && atRest() && !still.matches;
  return {
    leads,
    async leave(to) {
      const i = slab(to);
      hover(-1);
      if (!leads(to)) return;
      await new Promise<void>((done) => (dive = { i, u: 0, to: 1, done }));
      words();
    },
    pause() {
      live = false;
      setWatching(false);
      dive = undefined;
      cancelAnimationFrame(id);
      clearTimeout(resting);
      hover(-1);
      world.chapters.forEach((c) => c.dive?.open(0, 0));
      world.hide();
    },
    resume(from) {
      sections = find();
      world.layout(isTall());
      camera = journey(world.chapters, world.tall);
      want = clamp(Math.round(page()), 0, last);
      bound = -1;
      fade = 0;
      undoing = false;
      rate = 0;
      R = rest(Math.min(want, built() - 1));
      if (!want && !opened) R = still.matches ? R : 0; // the opening plays once, on arrival
      opened = true;
      const i = from ? slab(from) : -1;
      if (i >= 0 && world.chapters[want]?.dive && want < built() && !still.matches) dive = { i, u: 1, to: 0, done() {} };
      if (dive) world.chapters[want].dive?.open(dive.i, 1);
      setStop(want);
      seenScroll = scrollY;
      place();
      st.cut();
      house.rested();
      moved = false;
      dirty = 3;
      live = true;
      if (film) return;
      draw(0, 1 / 60);
      words();
      before = performance.now();
      id = requestAnimationFrame(tick);
    },
    dispose() {
      live = false;
      off.abort();
      html.style.cursor = "";
      offJump();
      offUndo();
      offWatch();
      cancelAnimationFrame(id);
      clearTimeout(resting);
    },
  };
}
