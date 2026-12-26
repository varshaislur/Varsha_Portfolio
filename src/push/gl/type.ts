import * as THREE from "three";
import { TessellateModifier } from "three/addons/modifiers/TessellateModifier.js";
import { Font } from "three/addons/loaders/FontLoader.js";
import heading from "./letters.json";
import small from "./letters-small.json";

type Glyphs = Record<string, { w: number; o: string }>;
const make = (glyphs: Glyphs, familyName: string) =>
  new Font({
    glyphs: Object.fromEntries(Object.entries(glyphs).map(([k, g]) => [k, { ha: g.w, x_min: 0, x_max: g.w, o: g.o }])),
    resolution: 1000,
    boundingBox: { xMin: 0, xMax: 1000, yMin: 0, yMax: 1000 },
    underlineThickness: 50,
    underlinePosition: -100,
    familyName,
    ascender: 1000,
    descender: -200,
    original_font_information: {},
  } as unknown as ConstructorParameters<typeof Font>[0]);

/** Unbounded Black for names and titles, Onest Semibold for the small print. The same two faces as the page. */
export const font = make(heading, "Unbounded");
export const smallFont = make(small, "Onest");
/** Height of a capital, for a letter size of 1. */
export const CAP = 1.042;
const SMALL_CAP = 0.982;

export function widthOf(text: string, size: number, { face = font, tight = 0 } = {}) {
  const g = (face === font ? heading : small) as Glyphs;
  return [...text].reduce((w, c) => w + (g[c].w / 1000 + tight) * size, 0) - tight * size;
}

/** Flat lettering facing +z. x runs from the left edge, the middle or the right edge; y = 0 is the middle of the capitals. */
export function lettering(text: string, size: number, { face = font, align = "left" as "left" | "middle" | "right", tight = 0, curve = 6 } = {}) {
  const g = (face === font ? heading : small) as Glyphs, shapes: THREE.Shape[] = [];
  let x = 0;
  for (const c of text) {
    for (const s of face.generateShapes(c, size)) shapes.push(moved(s, x));
    x += (g[c].w / 1000 + tight) * size;
  }
  const geo = new THREE.ShapeGeometry(shapes, curve);
  geo.deleteAttribute("uv");
  const w = x - tight * size;
  return geo.translate(align === "left" ? 0 : align === "right" ? -w : -w / 2, (-(face === font ? CAP : SMALL_CAP) * size) / 2, 0);
}
function moved(s: THREE.Shape, dx: number) {
  const shift = (p: THREE.Vector2) => new THREE.Vector2(p.x + dx, p.y), out = new THREE.Shape(s.getPoints(8).map(shift));
  out.holes.push(...s.holes.map((h) => new THREE.Path(h.getPoints(8).map(shift))));
  return out;
}

/** Bends flat lettering round a ball, facing +z. */
export function round(geo: THREE.BufferGeometry, radius: number) {
  const g = new TessellateModifier(radius * 0.12, 5).modify(geo), p = g.attributes.position, n = g.attributes.normal, r = radius * 1.004;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) / radius, b = p.getY(i) / radius, x = Math.sin(a) * Math.cos(b), y = Math.sin(b), z = Math.cos(a) * Math.cos(b);
    p.setXYZ(i, x * r, y * r, z * r);
    n.setXYZ(i, x, y, z);
  }
  return g;
}
