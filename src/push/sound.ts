import type { Ear, Kind } from "./hear";

// Every sound of the site, worked out from sine waves and noise. There are no recordings.
const TAU = Math.PI * 2;
/** Dominoes that fall quicker than this share a note, so a long row is a tune and not a rattle. */
const STEP = 0.074;
/** Chords in semitones from D, one for each eight dominoes. Any stretch of them sounds finished. */
const CHORDS = [[0, 4, 7], [-5, -1, 2], [-3, 0, 4], [-8, -5, -1], [-7, -3, 0], [0, 4, 7], [-7, -3, 0], [-5, -1, 2]];
const TUNE = CHORDS.flatMap(([a, b, c]) => [a, c, a + 12, b + 12, c + 12, b + 12, a + 12, c]);
const pitch = (semitones: number) => 293.66 * 2 ** (semitones / 12);

export function orchestra(context: AudioContext): Ear & { open(on: boolean): void } {
  const rate = context.sampleRate;
  const sample = (seconds: number, wave: (t: number, i: number) => number) => {
    const n = Math.floor(seconds * rate), b = context.createBuffer(1, n, rate), d = b.getChannelData(0);
    // Every sound starts and ends at nothing, so none of them clicks.
    for (let i = 0; i < n; i++) d[i] = wave(i / rate, i) * Math.min(1, i / 60, (n - i) / 400);
    return b;
  };
  const hiss = () => Math.random() * 2 - 1;
  /** Waves that die away: how high, how loud, how quickly. */
  const ring = (parts: [f: number, loud: number, fade: number][]) => (t: number) => parts.reduce((s, [f, l, k]) => s + l * Math.sin(TAU * f * t) * Math.exp(-k * t), 0);

  // ---------- the instruments ----------
  const kept = new Map<string, AudioBuffer>();
  const once = (name: string, make: () => AudioBuffer) => kept.get(name) ?? (kept.set(name, make()), kept.get(name)!);
  /** A wooden bar, struck with a soft mallet. */
  const bar = (f: number) => once(`bar${f | 0}`, () => {
    const body = ring([[f, 0.8, 3.2 + f / 130], [f * 3.93, 0.2, 20], [f * 9.2, 0.06, 60]]);
    return sample(1.1, (t) => body(t) + 0.09 * hiss() * Math.exp(-420 * t));
  });
  const tap = (i: number) => once(`tap${i}`, () => sample(0.07, ring([[900 + i * 170, 0.7, 95], [2300 + i * 260, 0.3, 160]])));
  const steel = (i: number) => once(`steel${i}`, () => sample(0.4, ring([[1710 + i * 90, 0.4, 26], [2790 + i * 60, 0.3, 34], [4380, 0.2, 48], [6120, 0.12, 70]])));
  const glass = (i: number) => once(`glass${i}`, () => sample(0.5, ring([[pitch([24, 28, 31, 36, 40][i]), 0.7, 16], [pitch([24, 28, 31, 36, 40][i]) * 2.76, 0.16, 40]])));
  const bell = () => once("bell", () => sample(3.4, ring([[293.66, 0.2, 1.1], [587.3, 0.5, 1.4], [698.5, 0.24, 2], [880, 0.2, 2.2], [1174.7, 0.26, 2.6], [1762, 0.12, 4], [2409, 0.09, 6], [3300, 0.05, 10]])));
  const thud = () => once("thud", () => {
    let low = 0;
    return sample(0.5, (t) => {
      low += (hiss() - low) * 0.035;
      return Math.sin(TAU * (46 * t + (72 / 26) * (1 - Math.exp(-26 * t)))) * 0.95 * Math.exp(-9 * t) + low * 1.6 * Math.exp(-24 * t);
    });
  });

  // ---------- the room ----------
  const out = context.createGain(), mix = context.createGain(), even = context.createDynamicsCompressor(), room = context.createConvolver(), far = context.createGain();
  out.gain.value = 0;
  mix.gain.value = 0.8;
  even.threshold.value = -16;
  even.ratio.value = 5;
  even.attack.value = 0.004;
  even.release.value = 0.16;
  room.buffer = (() => {
    const n = Math.floor(rate * 1.3), b = context.createBuffer(2, n, rate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      let soft = 0;
      for (let i = 0; i < n; i++) {
        soft += (hiss() - soft) * (0.5 - 0.38 * (i / n)); // the far wall takes the high tones
        d[i] = soft * Math.exp((-5.2 * i) / n) * Math.min(1, i / 300);
      }
    }
    return b;
  })();
  far.gain.value = 0.3;
  mix.connect(even);
  mix.connect(far).connect(room).connect(even);
  even.connect(out).connect(context.destination);

  let voices = 0;
  function sound(buffer: AudioBuffer, loud: number, at = context.currentTime, speed = 1) {
    if (voices > 40) return;
    const s = context.createBufferSource(), g = context.createGain(), side = context.createStereoPanner();
    s.buffer = buffer;
    s.playbackRate.value = speed;
    g.gain.value = loud;
    side.pan.value = (Math.random() - 0.5) * 0.5;
    s.connect(g).connect(side).connect(mix);
    voices++;
    s.onended = () => {
      voices--;
      side.disconnect();
    };
    s.start(at);
  }

  // ---------- the rolling ball ----------
  const rumble = context.createBufferSource(), tone = context.createBiquadFilter(), rolling = context.createGain();
  let brown = 0;
  rumble.buffer = sample(2.4, () => ((brown += (hiss() - brown) * 0.09), brown * 2.4));
  rumble.loop = true;
  tone.type = "bandpass";
  tone.Q.value = 0.8;
  rolling.gain.value = 0;
  rumble.connect(tone).connect(rolling).connect(mix);
  rumble.start();

  // ---------- what is heard ----------
  let step = 0, free = 0, tapped = 0;
  const last: Partial<Record<Kind, number>> = {}, any = (n: number) => Math.floor(Math.random() * n);
  /** The next note of the tune, on the beat. Returns false when there is no room for it yet. */
  function tune(loud: number, down: number, back: boolean) {
    const now = context.currentTime, at = Math.max(now, free);
    if (at - now > STEP * 0.7) return false;
    free = at + STEP;
    step = (step + (back ? -1 : 1) + TUNE.length) % TUNE.length;
    sound(bar(pitch(TUNE[step] - down)), loud, at);
    return true;
  }
  const kinds: Record<Kind, (force: number, back: boolean) => void> = {
    wood(force, back) {
      const now = context.currentTime, heavy = force > 0.6;
      const played = tune(0.2 + 0.16 * force, heavy ? 12 : 0, back);
      if (heavy && played) sound(thud(), 0.22 * force);
      if (now - tapped < 0.024) return;
      tapped = now;
      sound(tap(any(4)), 0.05 + 0.05 * force);
    },
    // On the chord the tune has reached, so that it never clashes with a row falling at the same time.
    note(force, back) {
      const chord = CHORDS[step >> 3];
      step = (step + (back ? -1 : 1) + TUNE.length) % TUNE.length;
      sound(bar(pitch(chord[any(3)] + 24)), 0.16 + 0.14 * force);
    },
    thud: (force) => sound(thud(), 0.75 * force, undefined, 1.15 - 0.2 * force),
    steel: (force) => sound(steel(any(3)), 0.26 * force),
    glass: (force) => sound(glass(any(5)), 0.13 * force, undefined, 0.99 + Math.random() * 0.02),
    bell: (force) => sound(bell(), 0.34 * force),
    tick: (force) => sound(tap(any(4)), 0.12 * force),
    // It hops a few times before it lies still, each hop shorter than the last.
    cup(force) {
      const now = context.currentTime, root = CHORDS[step >> 3][0];
      [0, 0.13, 0.22, 0.28].forEach((after, i) => sound(bar(pitch(root + (i % 2 ? 7 : 0))), force * 0.34 * 0.55 ** i, now + after));
    },
  };

  return {
    hit(kind, force, back) {
      const now = context.currentTime;
      // A jump can set off a whole row in one frame. One of them is enough.
      if (kind !== "wood" && now - (last[kind] ?? -1) < 0.03) return;
      last[kind] = now;
      kinds[kind](force, back);
    },
    roll(speed) {
      const now = context.currentTime, k = Math.min(1, speed / 34);
      rolling.gain.cancelScheduledValues(now);
      rolling.gain.setTargetAtTime(speed < 0.6 ? 0 : 0.5 * k ** 0.8, now, 0.05);
      tone.frequency.setTargetAtTime(130 + 520 * k, now, 0.06);
      // Nothing is said once the picture stands still, so it goes quiet by itself.
      rolling.gain.setTargetAtTime(0, now + 0.12, 0.07);
    },
    open(on) {
      const now = context.currentTime;
      out.gain.cancelScheduledValues(now);
      out.gain.setTargetAtTime(on ? 0.9 : 0, now, on ? 0.02 : 0.05);
      // The switch answers with the first notes of the tune.
      if (on) [0, 4, 7, 12].forEach((n, i) => sound(bar(pitch(n)), 0.26, now + 0.04 + i * 0.085));
      else setTimeout(() => out.gain.value < 0.02 && void context.suspend(), 500);
    },
  };
}
