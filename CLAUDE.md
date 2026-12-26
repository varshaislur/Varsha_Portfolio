# CLAUDE.md

Portfolio site for Varsha Islur. Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4. Setup and the content map are in `README.md`. The redesign is in `docs/superpowers/specs/2026-12-26-one-push-design.md`; check its status line before building any of it. `docs/REDESIGN.md` is an older idea that was turned down.

## Check your work

```bash
npm run lint
npm run typecheck
npm run build
```

The new site at `/push` has browser checks, which use the installed Chrome. Build, run `npx next start -p 3106`, then `npm run check:push`. The current site at `/` has no automated tests.

For anything visual, run the production build and look at the home page, one project page and one role page, at phone and desktop widths, with reduced motion on and off.

Full-page captures can differ by about 1% from run to run because Chrome changes how it smooths text. Zoom in before treating that as a regression.

## Rules

- **Never invent facts about Varsha.** Dates, numbers, roles and results come from the résumé, the project's own code, or Varsha. If something is unknown, leave it out.
- **Credit teams.** Several projects were built by hackathon teams. Say what Varsha did, not that Varsha did all of it.
- **This repo is public.** Keep keys, private notes and unflattering reviews out of it. `notes/` and `.env` are ignored on purpose.
- Every animation needs a still version under `prefers-reduced-motion`.

## Things that will catch you out

- There are two sites with separate root layouts: `src/app/(classic)` at `/` and `src/app/(push)` at `/push`, `/work/<name>` and `/facts`. `global-not-found.tsx` serves both and must not import fonts or style sheets, because they would then load on every page. It is plain CSS with a small inline script, and its `HOME` must change when the new site moves to `/`.
- One canvas and one renderer serve every page of the new site (`gl/house.ts`). `gl/host.ts` decides who draws: the run of nine stops (`gl/director.ts`) or a project page (`gl/visit.ts`). It lives in the layout, so going from a slab to a project never starts the 3D again.
- A project page has three scenes, `story`, `closer` and the next project's slab. Each is a pure function of its own time `t` (`gl/worlds/scene.ts`), and a scene off the screen neither plays nor draws. To add a project: its entry in `content.ts`, its words in `worlds.ts`, a file in `gl/worlds/`, a line in `plays` in `visit.ts`, and its pictures in `public/push/work`.
- Names and prices in the scenes are samples or come from the project's own files. Every sentence in `worlds.ts` was checked against that project's public code, so check again before changing one.
- In `src/push/gl` everything in the run is worked out from one number, `R`, the time since the first push. Nothing keeps its own state between frames, which is what makes rewinding, resizing and filming safe. Keep it that way.
- Every stop is a *chapter* (`src/push/gl/chapter.ts`): one file that returns its objects, ball path, camera shots and moments. To add one, write the file, add it to `makers` in `world.ts`, and set `ready: true` in `src/push/content.ts`. Stops are built one at a time while the picture is still, and never while the ball moves. Shaders are made in the background by `prepare()` in `world.ts`; a stop does not count as built until they are ready.
- Colours live in `src/push/colours.ts` and in the `stops` table in `content.ts`. The layout turns them into CSS variables, so do not repeat them in `push.css`.
- `set.ts` patches three.js shader text and throws if that text has changed, so check `/push` after any three.js update.
- "Set it up again" is a live rewind (`setItUpAgain` in `store.ts`, `UNDO` in `director.ts`). It only runs from the last stop with all nine built. Anywhere else, or with reduced motion, it is a plain jump to the top.
- The message card on `/push` posts to `/api/send-email`, which needs the mail settings in `.env.example`. The browser checks fake that address, so they never send anything.
- Sound is made in the browser, with no recordings. A scene lists its hits in `score` as `[time, kind, force]` (`gl/score.ts`), and domino rows made by `dominoes()` announce themselves. `hear.ts` is all the 3D knows of it; `sound.ts` loads only when sound is turned on.
- "Watch it run" (`setWatching` in `store.ts`, `lead()` in `director.ts`) only moves the page down one stop at a time when the reading time is over. Everything else is the ordinary run.
- Links between pages of the new site use `Way`. It asks the 3D for a way out (`Show.leads`), then turns the page (`ui/turn.ts`, view transitions), then falls back to a fade. Animation frames do not run while a page is being turned.
- `/facts` never starts the 3D, and must print on one A4 page. The browser checks count the pages.
- `/push?film` hands control of `R` to a script, and `/push?check` lets a script watch. Both add `window.__push`. On a project page the same two words add `window.__world`, with `draw(scene, t, dark)`, `state()` and `ends()`.
- The pictures in `public/push` are captures of each finished stop, and those in `public/push/work` of each project's two scenes. Take new ones when a stop or scene changes.
- Anything that first appears in the middle of a scene must be sent to the graphics chip beforehand (`house.prepare`, then `house.warm`), or the picture stops for a tenth of a second when it does.
- `next lint` no longer exists in Next 16. Use `npm run lint`.
- Keep `lucide-react` on 0.x. Version 1.96 has no `Github` or `Linkedin` icon, and four components import them.
- `HeroScene` reads `window` in its first render, so `Hero` must keep loading it with `ssr: false`.
- Setting state directly inside an effect fails lint (`react-hooks/set-state-in-effect`). Use a lazy `useState` initialiser or an event.
- `src/app/api/send-email/route.ts` always connects with `secure: true`, which means port 465.
- Some copy about Varsha sits in components, not in `src/data`: mainly `About.tsx`, plus section intros and `Contact.tsx`.
- `/api/projects`, `/api/skills` and `/api/experience` exist, but nothing in the site calls them.
- Words sit on top of the 3D, so look at a changed scene at 1280×720, 1366×640, 1920×950 and on a phone. Most overlaps only show in short, wide windows.
