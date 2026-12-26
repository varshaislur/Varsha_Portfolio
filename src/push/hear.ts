/** What the 3D can say it hears. */
export type Kind =
  | "wood" // one more domino has been hit: the next note of the tune
  | "note" // something lights up or stands up: a single clear note
  | "thud" // something heavy lands
  | "steel" // the ball hits something hard
  | "cup" // it drops into its cup
  | "glass"
  | "bell"
  | "tick"; // wheels, keys, paper

/** Turns what is heard into sound. */
export interface Ear {
  hit(kind: Kind, force: number, back: boolean): void;
  /** How fast the ball rolls, in steps a second. */
  roll(speed: number): void;
}

let ear: Ear | undefined;
/** Nobody listens until the sound is turned on, and then this costs nothing. */
export const hear = (kind: Kind, force = 1, back = false) => ear?.hit(kind, force, back);
export const hearRoll = (speed: number) => ear?.roll(speed);
export const isHeard = () => !!ear;

let context: AudioContext | undefined, made: Promise<Ear & { open(on: boolean): void }> | undefined, wanted = false;
/** Turns the sound on or off. Called from a click, because browsers only allow sound after one. */
export async function listen(on: boolean) {
  wanted = on;
  if (on) {
    if (!context) {
      const c = (context = new AudioContext());
      document.addEventListener("visibilitychange", () => (document.hidden || !wanted ? c.suspend() : c.resume()).catch(() => {}));
    }
    void context.resume();
    const c = context;
    made ??= import("./sound").then((m) => m.orchestra(c));
  }
  const all = await made;
  if (!all || wanted !== on) return; // changed again while it was loading
  ear = on ? all : undefined;
  all.open(on);
}
