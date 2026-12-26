# One Push, phase 1: the first push

> **For agentic workers:** built in one session by the author of the plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** the opening of the new site, running in the real app: dominoes set off a six-machine name, a steel ball runs through it, drops off the table and stands ABOUT up.

**Architecture:** one fixed canvas behind an ordinary scrolling page. Everything on it is a pure function of the reaction clock `R`, so it runs backwards as exactly as forwards. Scroll picks the stop to head for, and a director moves `R` there at a physical speed. Contact motion is worked out once at load and looked up after that.

**Tech stack:** Next.js 16 App Router, React 19, TypeScript, three.js 0.188.

**Spec:** `docs/superpowers/specs/2026-12-26-one-push-design.md`

## Global constraints

- The present site keeps working at `/` until phase 5. The new one lives at `/push`, with its own root layout and no shared styles.
- 60 frames a second at rest and never under 50 while moving, at 1440 x 810 on built-in graphics. 60 and 45 on a mid-range Android phone.
- Name, role and links readable as text within 1.5 seconds on 4G, before any 3D. Under 2 MB before stop 1 plays.
- Text contrast at least 4.5 to 1 in both modes. Body text at least 17 px.
- Reduced motion or no WebGL shows still pictures. All text is HTML.
- No invented facts. Copy is fixed by the spec.
- Colours come from the spec's tables, from one file.

## Review focus

1. Scrolling back halfway through a run: it rewinds from where it is, with no jump.
2. Turning a phone or resizing across the wide and tall layouts: the picture reframes and nothing is left behind.
3. A hidden tab coming back after a minute: the run continues, it does not skip.
4. Switching light and dark while something is falling, or twice quickly: the last choice wins.
5. Loading the page already scrolled to About, or with `#about`: it opens on About, finished, not on the opening.

## Files

| File | Does |
|---|---|
| `src/app/(classic)/` | The present site, moved as it is |
| `src/app/(push)/layout.tsx`, `push.css`, `push/page.tsx` | Root layout, styles and page of the new site |
| `src/push/content.ts` | Copy, stops, links |
| `src/push/ui/*.tsx` | Header, light switch, domino menu, stage mount |
| `src/push/gl/maths.ts` | Easing, seeded random, camera path, tables |
| `src/push/gl/stage.ts` | Renderer, lens effects, reflection pass, quality levels |
| `src/push/gl/set.ts` | Colours, light and dark, materials, floor, backdrop |
| `src/push/gl/topple.ts`, `track.ts` | Toppling maths, rails |
| `src/push/gl/parts.ts` | Shared shapes |
| `src/push/gl/name.ts` | The six machines and the ball's run through them |
| `src/push/gl/about.ts` | The drop, the rails, the letters that stand up |
| `src/push/gl/world.ts` | Puts the parts together, camera, `frame(R)` |
| `src/push/gl/director.ts` | Scroll, clock, pointer, quality |
| `scripts/check-push.mjs` | Browser checks for the points below |

## Tasks

- [x] **1. Foundation.** Route groups, layout, fonts, tokens, copy, header, menu as plain HTML. *Done when* `/` looks the same as before, `/push` reads properly with scripts off, and lint, typecheck and build pass.
- [x] **2. Rig.** Port the study's rig to typed modules. Add the per-pixel light and dark mix and the floor reflection. *Done when* a test floor switches with a wave.
- [x] **3. The name.** Six machines, dominoes, and the ball's run worked out once. *Done when* the ball never passes through anything in frame by frame stills, wide and tall.
- [x] **4. About.** Cup, drop, rails, loop, five letters, second cup. *Done when* it runs both ways without a jump.
- [x] **5. Director.** Scroll to stop, rewind, soft settle, pointer, quality steps, reduced motion and no WebGL stills. *Done when* the five review points pass in `scripts/check-push.mjs`.
- [x] **6. Speed.** Measure on a production build at 1440 x 810. Fix until the limits hold.
- [x] **7. Films.** Desktop light, desktop dark, phone. Look at them frame by frame before sending.
