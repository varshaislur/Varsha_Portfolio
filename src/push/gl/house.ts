import * as THREE from "three";
import { getTheme, onThemeChange } from "../store";
import { steelBall, type Mirrored } from "./ball";
import type { Lamp } from "./chapter";
import { aim, clamp, mix, step } from "./maths";
import { backdrop, floorMaterial, shared, studio } from "./set";
import { stage, type Quality } from "./stage";

/** Everything one picture needs besides the things standing in it. */
export interface Picture {
  shot: { pos: THREE.Vector3; look: THREE.Vector3; fov: number; ap: number };
  /** How far away the sharpest part is. Left out, it is what the camera looks at. */
  focus?: number;
  /** Which way round the sun stands. */
  turn: number;
  /** Height of the floor that mirrors in the dark, and how strongly. */
  mirror: { y: number; k: number };
  /** How far the floor melts into the sky's colours. */
  grade?: number;
  lamps: Lamp[];
  seen: Mirrored[];
}

export type House = Awaited<ReturnType<typeof openHouse>>;
export const breathe = () => new Promise((r) => setTimeout(r));
export const isTall = () => innerWidth / innerHeight < 0.86;
/** Seconds for new light to reach everything. */
const WAVE = 1.35;
/** The sun over the left shoulder. */
export const SUNNY = -0.805;

/**
 * What every view of the site shares: the renderer, the floor, the sky, the sun, the ball, the light switch and the
 * quality of the picture. The run of nine stops and the project worlds take turns in it.
 */
export async function openHouse(canvas: HTMLCanvasElement) {
  const html = document.documentElement, still = matchMedia("(prefers-reduced-motion: reduce)"), touch = matchMedia("(pointer: coarse)").matches;
  const quality: Quality = {
    scale: Math.min(devicePixelRatio, touch ? 1.6 : 1.5), samples: touch ? 2 : 4, shadow: touch ? 1024 : 2048,
    ao: true, dof: !touch, blur: true,
  };
  const st = stage(canvas, quality), { scene, renderer } = st;
  await breathe();

  // ---------- light ----------
  scene.environment = studio(renderer, false);
  scene.environmentIntensity = 0.62;
  shared.uEnvN.value = studio(renderer, true);
  const sun = new THREE.DirectionalLight("#fff6ea", 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(quality.shadow, quality.shadow);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 220;
  sun.shadow.bias = -0.0002;
  sun.shadow.radius = 3;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  // An empty first render makes the shadow map, so no real frame is drawn without one.
  const tiny = new THREE.WebGLRenderTarget(1, 1);
  renderer.shadowMap.needsUpdate = true;
  renderer.setRenderTarget(tiny);
  renderer.render(scene, st.camera);
  await breathe();

  // ---------- floor, sky and ball ----------
  const floor = floorMaterial(sun), ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), floor.material);
  ground.receiveShadow = true;
  ground.frustumCulled = false;
  scene.add(backdrop(), ground);
  st.mirror.hide = [ground];
  const ball = steelBall();
  scene.add(ball.mesh);

  /** Keeps the shadow map tight around what the camera sees. */
  const right = new THREE.Vector3(), up = new THREE.Vector3(), c = new THREE.Vector3(), SUN = new THREE.Vector3();
  function shade(target: THREE.Vector3, half: number, soft: number, turn: number) {
    SUN.set(0.721 * Math.sin(turn), 0.95, 0.721 * Math.cos(turn)).normalize();
    const s = sun.shadow.camera, texel = (half * 2) / sun.shadow.mapSize.x;
    right.set(0, 1, 0).cross(SUN).normalize();
    up.copy(SUN).cross(right);
    c.copy(right).multiplyScalar(Math.round(target.dot(right) / texel) * texel).addScaledVector(up, Math.round(target.dot(up) / texel) * texel).addScaledVector(SUN, target.dot(SUN));
    sun.target.position.copy(c);
    sun.position.copy(c).addScaledVector(SUN, 90);
    sun.target.updateMatrixWorld();
    sun.updateMatrixWorld();
    if (s.right !== half) {
      s.left = s.bottom = -half;
      s.right = s.top = half;
      s.updateProjectionMatrix();
    }
    shared.uSoft.value = soft / (half * 2);
    floor.sync();
    renderer.shadowMap.needsUpdate = true;
  }

  /** Light from glowing things on the dark floor. When there are too many, the nearest to what the camera looks at win. */
  function shine(all: Lamp[], look: THREE.Vector3) {
    const n = shared.uLamp.value.length, on = all.filter((l) => l.glow.value > 0.01);
    if (on.length > n) on.sort((a, b) => Number(b.first ?? 0) - Number(a.first ?? 0) || Math.hypot(a.x - look.x, a.z - look.z) - Math.hypot(b.x - look.x, b.z - look.z));
    for (let k = 0; k < n; k++) {
      const l = on[k], to = shared.uLamp.value[k];
      if (!l) {
        to.w = 0;
        continue;
      }
      to.set(l.x, l.z + 1.5, l.reach ?? 10, clamp(l.glow.value, 0, 2) * 0.2);
      shared.uLampC.value[k].set(l.colour.r, l.colour.g, l.colour.b, l.y);
    }
  }

  // ---------- the light switch ----------
  // The lights change as a ring: `inside` says whether it is dark within, `wave` how far it has spread, `grow` which way it is going.
  const light = { inside: getTheme() === "dark", wave: 1, grow: 1 }, middle = new THREE.Vector2();
  /** Moves the ring on. Returns true while it does. */
  function spread(dt: number) {
    if (light.wave >= 1) return false;
    light.wave = clamp(light.wave + (still.matches ? light.grow : (light.grow * dt) / WAVE));
    if (light.wave <= 0) {
      // Shrunk to nothing: the old light has won everywhere.
      light.inside = !light.inside;
      light.wave = light.grow = 1;
    }
    return true;
  }
  /** Ends the ring at once, for when nobody can see it. */
  function settle() {
    if (light.wave >= 1) return;
    if (light.grow < 0) light.inside = !light.inside;
    light.wave = light.grow = 1;
  }
  const isDark = () => light.inside === light.grow > 0;
  const offTheme = onThemeChange(() => {
    const next = getTheme() === "dark";
    if (next === isDark()) return;
    if (light.wave < 1) light.grow = -light.grow; // a change of mind half way turns the ring round
    else {
      light.inside = next;
      light.wave = 0.0001;
      light.grow = 1;
      const from = ball.mesh.visible ? ball.mesh.position : seenAt;
      middle.set(from.x, from.z);
    }
  });
  const eye = new THREE.Vector3(), ray = new THREE.Vector3(), seenAt = new THREE.Vector3();
  /** Has the ring of light or dark reached the floor behind the words at the bottom of the screen? */
  function passed(tall: boolean) {
    if (light.wave >= 1) return true;
    st.camera.getWorldPosition(eye);
    ray.set(tall ? -0.3 : -0.6, tall ? -0.7 : -0.74, 0.5).unproject(st.camera).sub(eye);
    if (ray.y >= -1e-3) return light.wave > 0.6;
    eye.addScaledVector(ray, (st.mirror.y - eye.y) / ray.y);
    return Math.hypot(eye.x - middle.x, eye.z - middle.y) < shared.uWave.value.z;
  }
  /** Words change colour when the new light reaches them, so they can be read all the way through. */
  function words(tall: boolean) {
    const low = passed(tall) === light.inside ? "dark" : "light", high = light.wave > (tall ? 0.6 : 0.76) === light.inside ? "dark" : "light";
    if (html.dataset.low !== low) html.dataset.low = low;
    if (html.dataset.high !== high) html.dataset.high = high;
  }

  // ---------- one picture ----------
  const pointer = new THREE.Vector2(), lean = new THREE.Vector2();
  /** A little sideways travel with the pointer, to show that things are solid. Returns true while the view moves. */
  function follow(dt: number) {
    const k = 1 - Math.exp(-dt * 5), dx = (pointer.x - lean.x) * k, dy = (pointer.y - lean.y) * k;
    if (Math.abs(dx) + Math.abs(dy) <= 2e-5) return false;
    lean.x += dx;
    lean.y += dy;
    return true;
  }
  const pos = new THREE.Vector3(), tint = [new THREE.Color("#1a1440"), new THREE.Color("#000")], side = new THREE.Vector3();
  let drawn = 0;
  function paint({ shot, focus, turn, mirror, grade = 0, lamps, seen }: Picture, time: number, dt: number) {
    const { inside, wave } = light, u = wave * wave * (0.35 + 0.65 * wave), whole = wave >= 1;
    shared.uWave.value.set(middle.x, middle.y, whole ? 1e6 : 2 + 150 * u, inside ? 1 : -1);
    const night = inside ? step(0, 0.7, wave) : 1 - step(0.3, 1, wave), any = inside || !whole;
    const L = st.look, dist = shot.pos.distanceTo(shot.look);
    L.bloom = mix(0.035, 0.13, night);
    L.vignette = mix(0.12, 0.3, night);
    L.aoTint.copy(tint[0]).lerp(tint[1], night);
    L.aperture = shot.ap;
    L.focus = focus ?? dist;
    pos.copy(shot.pos);
    side.set(shot.pos.z - shot.look.z, 0, shot.look.x - shot.pos.x).normalize();
    pos.addScaledVector(side, lean.x * dist * 0.045);
    pos.y = Math.max(0.6, pos.y + lean.y * dist * 0.022);
    aim(st.camera, pos, shot.look, shot.fov);

    seenAt.copy(shot.look);
    shade(shot.look, clamp(dist * Math.tan((shot.fov * Math.PI) / 360) * Math.max(1, st.camera.aspect) * 1.12, 9, 72), 0.24, turn);
    shine(lamps, shot.look);
    shared.uPool.value.set(shot.look.x, shot.look.z, dist * 1.4);
    shared.uFront.value.set(pos.x - shot.look.x, pos.z - shot.look.z).normalize();
    shared.uGrade.value = grade;
    // The dark floor is a mirror.
    const M = st.mirror;
    M.y = mirror.y;
    M.on = any && mirror.k > 0;
    shared.uMirK.value.set(M.y, M.on ? mirror.k : 0);
    shared.uMirM.value = M.matrix;
    shared.uMir.value = M.texture;
    if (ball.mesh.visible) ball.look(seen);
    st.render(time, dt);
    drawn++;
  }

  // ---------- quality ----------
  const cheaper: (() => void)[] = [
    () => (quality.scale *= 0.87),
    () => ((quality.samples = 2), (quality.scale *= 0.92)),
    () => (quality.scale *= 0.87),
    () => (quality.dof = false),
    () => (quality.scale *= 0.85),
    () => (quality.ao = false),
    () => (quality.blur = false),
    () => (quality.scale *= 0.8),
  ];
  let slow = 0, frames = 0, mean = 16;
  /** Told how long a moving frame took. Too many slow ones, and the picture gets a little cheaper to draw. */
  function judge(ms: number) {
    mean += (ms - mean) * 0.08;
    if (++frames < 24) return; // the first frames are always slow
    slow = clamp(slow + (ms > 19.5 ? 1 : -0.6), 0, 30);
    if (slow < 9 || !cheaper.length) return;
    cheaper.shift()!();
    slow = 0;
    frames = 12;
  }

  // ---------- getting something new ready ----------
  /** Has the shaders for something new made in the background, so the page never waits for them. */
  async function prepare(root: THREE.Object3D) {
    renderer.setRenderTarget(tiny);
    await renderer.compileAsync(root, st.camera, scene);
    // three.js waits for only one of the two shaders a see-through, two-sided material needs.
    const made = () => (renderer.info.programs ?? []).every((p) => (p as unknown as { isReady(): boolean }).isReady());
    while (!made()) await new Promise((done) => setTimeout(done, 16));
  }
  /** Sends something new to the graphics chip while nothing is moving, so its first real frame is not late. */
  function warm(root: THREE.Object3D) {
    const culled: THREE.Object3D[] = [], was = root.visible;
    root.visible = true;
    root.traverse((o) => {
      if (!o.frustumCulled) return;
      o.frustumCulled = false;
      culled.push(o);
    });
    const others = scene.children.filter((o) => o !== root && !(o instanceof THREE.Light) && o.visible);
    others.forEach((o) => (o.visible = false));
    renderer.setRenderTarget(tiny);
    renderer.render(scene, st.camera);
    others.forEach((o) => (o.visible = true));
    culled.forEach((o) => (o.frustumCulled = true));
    root.visible = was;
  }

  // ?film lets a script place everything itself, ?check lets one watch. Asked once, on the first page.
  const asked = new URLSearchParams(location.search), script = { film: asked.has("film"), check: asked.has("check") };
  const off = new AbortController();
  addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse" && !still.matches) pointer.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  }, { signal: off.signal, passive: true });
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault(), { signal: off.signal });
  canvas.addEventListener("webglcontextrestored", () => location.reload(), { signal: off.signal });

  return {
    canvas, st, scene, quality, still, touch, script, ball, floor, light, pointer,
    spread, settle, isDark, words, follow, paint, judge, prepare, warm,
    /** After a pause or a build the next frames say nothing about speed. */
    rested: () => (frames = 0),
    get mean() {
      return mean;
    },
    get drawn() {
      return drawn;
    },
    dispose() {
      off.abort();
      offTheme();
      delete html.dataset.low;
      delete html.dataset.high;
      st.dispose();
    },
  };
}
