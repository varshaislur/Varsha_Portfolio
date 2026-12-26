# One Push, phase 2: the run

> **For agentic workers:** built in one session by the author of the plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** stops 3 to 9, so the chain runs from the first domino to "Contact me" and back.

**Architecture:** every stop is a *chapter*: one file that builds its objects and hands back its ball path, camera shots, moments and lamps. The world plays whichever chapter holds the clock. Chapters are built one ahead, while the picture is still, so a visitor never waits and the opening never stutters.

**Spec:** `docs/superpowers/specs/2026-12-26-one-push-design.md`. Phase 1's global constraints still hold.

## What a chapter hands back

`src/push/gl/chapter.ts`

| Field | Is |
|---|---|
| `root`, `set(R)`, `dispose()` | Its objects, and where they are at moment R |
| `tape` | The ball, from the end of the stop before to its own end |
| `events` | `START` (the end of the stop before), `LAND` (the floor changes colour), `SHOW` (its words appear), `CLEAR` (the stop before is out of sight), `END` |
| `landed` | Where the new floor colour spreads from |
| `shots` | Camera keys, the last one at `END` |
| `seen`, `lamps` | What the ball reflects, and what lights the dark floor |
| `touch` | Things that answer the pointer, if any |

## Rules for every chapter

- The clock never passes the end of a stop until the stop after next is built.
- The last camera key of a chapter does not move when the next chapter is added.
- Wide runs to the right. Tall runs to the left after About, because that is where its cup stands. Both use the same code with a direction of 1 or -1.
- Pointer effects are the only thing allowed to live outside `R`. They fade out before the next push starts.

## Review focus

1. Jumping from stop 1 to stop 4 in the menu: it cuts to just before stop 4 arrives, it does not fly through everything.
2. Scrolling faster than chapters can be built: the ball waits in its cup, then goes on.
3. Turning a phone at stop 3 or 4: it stays on that stop, finished.
4. Opening the page at `#work`: it opens on Work, finished.
5. Every skill and every project can be read and reached without a mouse, and without the 3D.

## Tasks

- [x] **1. Chapters.** Move name and About behind the interface; floor colours, camera, words, menu and page follow the list of stops. *Done when* `check:push` still passes and the approved shots look the same.
- [x] **2. What I work with.** A funnel swallows the ball, a cradle of six balls swings, the last one is caught and held. *Done when* every list reads at 1366 x 768 and on a phone.
- [x] **3. Work.** The cradle serves the ball over a row of nine slabs, and it hops across their names. *Done when* each slab lifts, says what it is and opens its project.
- [x] **4. Film stops 1 to 4** and send.
- [x] **5. Where it led.** Drawbridges, with the mentoring and HackNiche shots.
- [x] **6. Every push.** One domino for each public commit.
- [x] **7. Mumbai to Pune.**
- [x] **8. From above,** then **Contact me.**
- [x] **9. Speed, checks, stills, films.** Left for phase 5: on a laptop in dark mode the flights into stops 8 and 9 drop to between 39 and 53 frames a second for about a second, and building a stop can hold the page for up to a quarter of a second while nothing moves. Not yet tried on a real phone, Safari or Firefox.
