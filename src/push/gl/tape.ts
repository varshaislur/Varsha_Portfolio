import { Quaternion, Vector3 } from "three";

const HZ = 240;

/** A move worked out once and looked up after that, so it plays the same forwards, backwards and at any speed. */
export class Tape {
  readonly p: number[] = [];
  readonly q: number[] = [];
  private turn = new Quaternion();
  private last?: Vector3;
  constructor(readonly start: number, private radius = 0.5) {}
  static readonly dt = 1 / HZ;
  get t() {
    return this.start + this.p.length / 3 / HZ;
  }
  /** Adds the next position. `up` points from what the ball rolls on to the ball. */
  add(p: Vector3, up = new Vector3(0, 1, 0), grip = 1) {
    if (this.last) {
      const d = p.clone().sub(this.last), axis = up.clone().cross(d), l = axis.length();
      if (l > 1e-6) this.turn.premultiply(new Quaternion().setFromAxisAngle(axis.divideScalar(l), (l * grip) / this.radius)).normalize();
    }
    this.last = p.clone();
    this.p.push(p.x, p.y, p.z);
    this.q.push(this.turn.x, this.turn.y, this.turn.z, this.turn.w);
  }
  at(t: number, pos: Vector3, turn?: Quaternion) {
    const n = this.p.length / 3 - 1, x = Math.min(n, Math.max(0, (t - this.start) * HZ)), i = Math.min(n - 1, Math.floor(x)), k = x - i, a = i * 3, b = a + 3;
    pos.set(this.p[a] + (this.p[b] - this.p[a]) * k, this.p[a + 1] + (this.p[b + 1] - this.p[a + 1]) * k, this.p[a + 2] + (this.p[b + 2] - this.p[a + 2]) * k);
    if (turn) {
      const c = i * 4;
      turn.set(this.q[c], this.q[c + 1], this.q[c + 2], this.q[c + 3]).slerp(tmp.set(this.q[c + 4], this.q[c + 5], this.q[c + 6], this.q[c + 7]), k);
    }
    return pos;
  }
  get end() {
    return this.start + (this.p.length / 3 - 1) / HZ;
  }
}
const tmp = new Quaternion();

/** One number over time, recorded the same way. */
export class Dial {
  readonly v: number[] = [];
  constructor(readonly start: number) {}
  add(x: number) {
    this.v.push(x);
  }
  at(t: number) {
    const n = this.v.length - 1, x = Math.min(n, Math.max(0, (t - this.start) * HZ)), i = Math.min(n - 1, Math.floor(x));
    return n < 1 ? this.v[0] : this.v[i] + (this.v[i + 1] - this.v[i]) * (x - i);
  }
}
