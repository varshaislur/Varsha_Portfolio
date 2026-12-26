# One Push, phase 4: the extras

**Goal:** sound, "Watch it run", a facts page, page changes that tip over like a slab, and a 404 with a domino missing.

**Spec:** `docs/superpowers/specs/2026-12-26-one-push-design.md`, section "The interface". Rewind was built in phase 2.

## Decisions

- **Watch it run plays live, not as a video.** The run already plays itself. Live it stays sharp on every screen, follows the light switch and the sound, and costs no download. The scroll follows along, so stopping leaves the visitor at that stop. Without WebGL or with reduced motion there is nothing to play, and the button is not shown.
- **Sound is made in the browser**, so there are no files to load or license. The 3D tells `hear.ts` what hit what. Nothing listens until the switch is turned on, and `sound.ts` is only downloaded then.
- **Page changes use the browser's view transitions.** Diving into a slab and the next project's slab keep the way out they have. Browsers without view transitions keep the short fade.
- **The facts page never starts the 3D.** It must open at once and print on one page.
- **The 404 is CSS 3D with a few lines of script**, because `global-not-found.tsx` cannot bring fonts or style sheets.

| File | Job |
|---|---|
| `hear.ts` | What the 3D says it hears, and the switch |
| `sound.ts` | Turns that into notes |
| `gl/score.ts` | Plays the hits of a stop or a scene between two moments, and the rolling ball |
| `ui/SoundSwitch.tsx`, `ui/Watch.tsx`, `ui/turn.ts` | The switch, the two watch buttons, the page change |
| `app/(push)/facts/page.tsx` | The facts page |
| `app/global-not-found.tsx` | The 404 |

## Review focus

- Turning the sound on in the middle of a long row, or after a jump: one note, never a burst.
- Scrolling, a key or a menu choice while the run plays itself: the visitor always wins.
- Leaving a page before the next one is ready: the page changes anyway, and never hangs on a frozen picture.
- Facts opened first, then the start: the opening still plays.
- The 404 without scripts, with less motion, and from a keyboard.

## Tasks

- [x] 1. Sound: hits of all nine stops and sixteen scenes, the rolling ball, the switch.
- [x] 2. Watch it run, and Stop.
- [x] 3. Facts, on screen and on one printed page. Header and menu get their final links.
- [x] 4. Page changes.
- [x] 5. 404.
- [x] 6. Browser checks for all five, speed, pictures at the usual sizes, films for approval.
