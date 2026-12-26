import type { Color, Group, Intersection, IUniform, Vector3 } from "three";
import type { Mirrored } from "./ball";
import type { Hit } from "./score";
import type { Key } from "./shots";
import type { Tape } from "./tape";

/** Something that shines, and so lights the dark floor around it. */
export interface Lamp {
  x: number;
  y: number;
  z: number;
  colour: Color;
  glow: IUniform<number>;
  /** How far its light gets. */
  reach?: number;
  /** Always lit, however many others there are. */
  first?: boolean;
}

export interface Moments {
  /** When the stop before this one ended. */
  START: number;
  /** When its colour lands on the floor. */
  LAND: number;
  /** When its words appear. */
  SHOW: number;
  /** When the stop before it is out of sight and can be put away. */
  CLEAR: number;
  /** When the ball is in its cup. */
  CUPPED: number;
  /** When everything has come to rest. */
  END: number;
  [name: string]: number;
}

/** One stop of the run. Everything it shows is worked out from the reaction clock. */
export interface Chapter {
  root: Group;
  set(R: number): void;
  /** The ball, from START to END. */
  tape: Tape;
  events: Moments;
  landed: Vector3;
  shots: Key[];
  seen: Mirrored[];
  lamps: Lamp[];
  /** What can be heard, and when. The dominoes speak for themselves. */
  score?: Hit[];
  /** Tells the chapter how far the next one has tipped its cup over. */
  tip?(angle: number): void;
  /** How far this chapter has tipped the cup of the one before it. */
  tipping?(R: number): number;
  /** Things that answer the pointer while the stop is at rest. */
  touch?: Touch;
  /** Points for the page to line its words up with, one for each `data-thing`, and whether there is room for that on the screen. */
  under?: { points: Vector3[]; fits(at: { x: number; y: number }[], w: number, h: number): boolean };
  /** Opens up around one of its things, `u` from 0 to 1, for the camera to dive into it. */
  dive?: { open(i: number, u: number): void; into(i: number): { pos: Vector3; look: Vector3; fov: number } };
  /** A number for the page to show while the stop plays. */
  count?(R: number): number;
  dispose(): void;
}

export interface Touch {
  /** Boxes to test the pointer against. The index is what gets passed on. */
  things: import("three").Object3D[];
  /** Which thing was hit, when one box stands for many, and a line about that very part. */
  pick?(hit: Intersection): number;
  say?(hit: Intersection): string;
  /** Eases towards the thing under the pointer. Returns true while anything is still moving. */
  hover(i: number, dt: number): boolean;
  /** Called when a thing is chosen, with the time since. Returns true while it plays. */
  poke?(i: number, u: number): boolean;
}
