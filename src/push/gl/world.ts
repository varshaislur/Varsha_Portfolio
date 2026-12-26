import * as THREE from "three";
import { stops } from "../content";
import { buildAbout, EDGE } from "./about";
import { buildAbove } from "./above";
import type { Chapter, Lamp } from "./chapter";
import { buildContact } from "./contact";
import { breathe, SUNNY, type House } from "./house";
import { buildLed } from "./led";
import { clamp, mix, step } from "./maths";
import { buildName, TABLE } from "./name";
import { buildPlaces } from "./places";
import { buildPushes } from "./pushes";
import { colour, shared } from "./set";
import { buildTools } from "./tools";
import { buildWork } from "./work";

export type World = Awaited<ReturnType<typeof buildWorld>>;

/** Every stop after the name, in order. Each one starts from where the last left the ball. */
const makers: ((tall: boolean, before: Chapter) => Chapter)[] = [(tall, before) => buildAbout(tall, before.events.END), buildTools, buildWork, buildLed, buildPushes, buildPlaces, buildAbove, buildContact];
/** How many stops are finished. */
export const STOPS = makers.length + 1;

const paints = stops.map((s) => ({ day: colour(s.day), night: colour(s.night), sky: [colour(s.sky[0]), colour(s.sky[1])] }));

/** Builds the first stops up to `upto` in steps, with a pause between them, so the page keeps answering while it loads. */
export async function buildWorld(house: House, tall: boolean, upto: number) {
  const { st, scene, ball, floor } = house;
  const table = new THREE.Mesh(tableTop(), floor.material);
  table.castShadow = table.receiveShadow = true;
  table.frustumCulled = false;
  scene.add(table);
  st.mirror.hide.push(table);

  // ---------- what stands on them ----------
  let name = buildName(tall), chapters: Chapter[] = [name];
  scene.add(name.root);
  /** Builds the next stop. Returns false when there is none left. */
  function grow() {
    const make = makers[chapters.length - 1];
    if (!make) return false;
    const next = make(tall, chapters[chapters.length - 1]);
    chapters.push(next);
    scene.add(next.root);
    return true;
  }
  while (chapters.length <= upto && chapters.length < STOPS) {
    await breathe();
    grow();
  }
  await breathe();
  /** The stop whose shaders are still being made. It stays out of the picture until they are. */
  let cold: Chapter | undefined;
  /** Has the shaders of the newest stop made in the background, so the page never waits for them. */
  async function prepare() {
    const newest = (cold = chapters[chapters.length - 1]);
    await house.prepare(newest.root);
    if (cold === newest) cold = undefined;
  }
  /** Sends a new stop to the graphics chip while nothing is moving, so its first real frame is not late. */
  const warm = () => house.warm(chapters[chapters.length - 1].root);
  function layout(next: boolean) {
    if (next === tall) return false;
    tall = next;
    const many = chapters.length;
    for (const c of chapters) {
      scene.remove(c.root);
      c.dispose();
    }
    name = buildName(tall);
    chapters = [name];
    scene.add(name.root);
    while (chapters.length < many) grow();
    return true;
  }

  const pos = ball.mesh.position;
  let now = 0;
  const glowing = colour("#ff6f4d");
  /** The stop that the ball is at or on its way to. */
  const leg = (R: number) => {
    const i = chapters.findIndex((c) => R <= c.events.END + 1e-6);
    return i < 0 ? chapters.length - 1 : i;
  };
  /** Puts everything where it is at moment R of the reaction. */
  function set(R: number) {
    now = R;
    ball.mesh.visible = true;
    if (R <= name.events.CATCH) {
      pos.copy(name.wait);
      ball.mesh.quaternion.set(0.35, 0.2, 0.28, 0.87).normalize();
    } else chapters[leg(R)].tape.at(R, pos, ball.mesh.quaternion);
    const onTable = R < (chapters[1]?.events.LAND ?? 1e9) && pos.x < EDGE;
    ball.floor.set(onTable ? TABLE : 0, onTable ? EDGE : 1e6);
    chapters.forEach((c, i) => {
      const next = chapters[i + 1];
      c.root.visible = c !== cold && R > c.events.START - 2 && (!next || R < next.events.CLEAR);
      if (!c.root.visible) return;
      c.set(R);
      if (next?.tipping) c.tip?.(next.tipping(R));
    });
    shared.uNow.value = R;
    // Each landing repaints the floor, starting where the push touches it.
    let at = 1;
    while (at + 1 < chapters.length && R >= chapters[at + 1].events.LAND) at++;
    const a = paints[at - 1], b = paints[at], land = chapters[at], u = land ? R - land.events.LAND : -1;
    shared.uDayA.value.copy(a.day);
    shared.uNightA.value.copy(a.night);
    shared.uDayB.value.copy(b.day);
    shared.uNightB.value.copy(b.night);
    shared.uSkyA.value = a.sky;
    shared.uSkyB.value = b.sky;
    if (land) shared.uRing.value.set(land.landed.x, land.landed.z, u <= 0 ? -5 : 10 * u + 62 * u * u);
    table.visible = at === 1 && u < 1.6;
  }

  /** On a phone the run turns left after About, so the lamp swings round to stay behind the camera. */
  function turn() {
    const third = chapters[2]?.events;
    return tall && third ? mix(SUNNY, -SUNNY, step(third.START, third.LAND, now)) : SUNNY;
  }

  /** Everything that shines, the ball first: on its way it carries a light of its own, weaker the higher it is. */
  function lamps(): Lamp[] {
    const i = leg(now), e = chapters[i].events, floorY = i < 2 && pos.x < EDGE ? TABLE : 0;
    const rolling = i ? step(e.START, e.START + 0.4, now) * (1 - step(e.CUPPED - 0.5, e.CUPPED, now)) : 0;
    const ride = { x: pos.x, y: floorY, z: pos.z - 1.5, colour: glowing, glow: { value: 2.4 * rolling * clamp(1.15 - (pos.y - floorY) / 9) }, first: true };
    return [ride, ...chapters.flatMap((c) => (c.root.visible ? c.lamps : []))];
  }

  /** Makes room for another view. The next `set` brings everything back. */
  function hide() {
    for (const c of chapters) c.root.visible = false;
    table.visible = false;
  }

  return {
    set, turn, lamps, layout, grow, prepare, warm, leg, hide, ball,
    get chapters() {
      return chapters;
    },
    get first() {
      return name.first;
    },
    get tall() {
      return tall;
    },
    seen: () => chapters.flatMap((c) => (c.root.visible ? c.seen : [])),
  };
}

/** A table without end to the left and the back, with a rounded edge on the right. */
function tableTop() {
  const line: [number, number][] = [[-700, TABLE], [EDGE - 1.2, TABLE]];
  for (let i = 1; i <= 14; i++) {
    const a = ((i / 14) * Math.PI) / 2;
    line.push([EDGE - 1.2 + 1.2 * Math.sin(a), TABLE - 1.2 + 1.2 * Math.cos(a)]);
  }
  line.push([EDGE, 0]);
  const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  line.forEach(([x, y], i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
    let nx = a[1] - b[1], ny = b[0] - a[0];
    if (i < 2) [nx, ny] = [0, 1];
    if (i > line.length - 3) [nx, ny] = [1, 0];
    const l = Math.hypot(nx, ny);
    for (const z of [700, -700]) {
      pos.push(x, y, z);
      nor.push(nx / l, ny / l, 0);
    }
    if (i) {
      const k = i * 2;
      idx.push(k - 2, k, k - 1, k, k + 1, k - 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}
