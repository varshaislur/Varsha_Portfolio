# One Push, phase 3: eight project worlds

**Goal:** every project opens into a world of its own at `/work/<name>`, reached by diving into its slab.

**Spec:** `docs/superpowers/specs/2026-12-26-one-push-design.md`, section "Project worlds". The order was agreed: Educare, Inventory System, Gitlytics, then MindLink, MusicSpace, ShopCart, Unhinged, Unisphere.

## How it fits together

One canvas and one WebGL context live in the `(push)` layout, so moving between the run and a world never starts the 3D again.

| File | Job |
|---|---|
| `gl/house.ts` | What every view shares: renderer, floor, sky, sun, ball, picture quality, the ring of light, pointer lean, `paint(picture)` |
| `gl/host.ts` | Decides which view has the canvas, and swaps them |
| `gl/director.ts` | The run of nine stops, as before, plus the dive into a slab |
| `gl/visit.ts` | A project page: three scenes, each with its own clock, one canvas that moves to whichever is on screen |
| `gl/worlds/scene.ts` | What a scene is: `set(t)`, `END`, `shots`, lamps, loose pieces |
| `gl/worlds/<name>.ts` | `story` and `closer` of one project |
| `gl/worlds/next.ts` | The next project's slab, already tipping. Shared by all |
| `worlds.ts` | Every word on the project pages |
| `app/(push)/work/[name]/page.tsx` | The page |

A scene is a pure function of its own time `t`, like the run is of `R`. The only state outside `t` is how far loose pieces sway from the pointer.

## Rules for every world

- The push arrives from the left as a few red dominoes, and sets the machine off.
- 10 to 15 seconds, then rest. "Play again" runs it backwards, then forwards.
- Scrolling never drives the story. A scene that is off screen does not play or draw.
- Nothing to answer, win or try.
- Every fact is checked against the project's public code. Sample content is labelled as a sample. Teams are credited by size, never by who did what.
- Text at least 4.5:1, body at least 17px, all of it real HTML. Pictures stand in when there is no WebGL.
- 60 frames a second on a laptop, never under 50 while moving.

## Tasks

- [x] 1. Shared house, with the run moved on to it. Proof: all 20 existing checks still pass.
- [x] 2. Route, words, page parts, `Play again`, screenshots that stand like cards.
- [x] 3. Dive in from stop 4, and out again with the browser's back button.
- [x] 4. Educare: story and "How an answer gets its marks". Film for review.
- [x] 5. Inventory System: story and "One warning, never two".
- [x] 6. Gitlytics: story and "A README from seven kinds of file".
- [x] 7. MindLink. 8. MusicSpace. 9. ShopCart. 10. Unhinged. 11. Unisphere.
- [x] 12. Checks for every world: opens, plays, rests, plays again, next, back, reduced motion, no scripts, phone.
- [ ] 13. Stills, films (phone and desktop, light and dark), documents.

Old numbered addresses redirect when the new site replaces the present one (phase 5), because the present site still uses them.

## Most likely to go wrong

- Clicking a slab before its world has loaded: the picture holds on the slab's plain colour, never on a half-built scene.
- Leaving in the middle of a story, and coming back.
- Scrolling straight to the bottom before the later scenes are built.
- Turning a phone while a story plays.
- Opening a project address directly, or in a new tab.
