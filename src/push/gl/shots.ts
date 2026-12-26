export interface Shot {
  pos: number[];
  look: number[];
  fov: number;
  /** How open the lens is. 0 keeps everything sharp. */
  ap: number;
  /** How much further back a stubby phone or a tablet stands, to leave room for words underneath. */
  room: number;
}
/** A shot at a moment of the reaction. */
export type Key = Shot & { p: number };

export const key = (p: number, pos: number[], look: number[], fov: number, ap = 0, room = 0): Key => ({ p, pos, look, fov, ap, room });

/** A shot described by what it shows: so many units from top to bottom, seen from `pitch` radians above and `yaw` to the side. */
export function see(p: number, look: [number, number, number], height: number, pitch: number, fov: number, yaw = 0, ap = 0, room = 0): Key {
  const d = height / 2 / Math.tan((fov * Math.PI) / 360);
  return key(p, [look[0] + d * Math.sin(yaw) * Math.cos(pitch), look[1] + d * Math.sin(pitch), look[2] + d * Math.cos(yaw) * Math.cos(pitch)], look, fov, ap, room);
}
