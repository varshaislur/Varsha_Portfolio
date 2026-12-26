# Varsha Islur: portfolio

The source of Varsha's portfolio site, live at https://varsha-portfolio-lake.vercel.app

Built with Next.js 16 (App Router), React 19, TypeScript and Tailwind CSS 4. The current site uses no animation or 3D libraries: its hero is a plain canvas. The new site, being built at `/push` and `/work/<project>`, uses three.js.

## Run it

You need Node 20.9 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

| Command | What it does |
|---|---|
| `npm run dev` | Runs the site locally and reloads as you edit |
| `npm run build`, then `npm start` | Builds the production site, then serves it |
| `npm run lint` | Checks the code with ESLint |
| `npm run typecheck` | Checks the types without building |
| `npm run check:push` | Checks the new site in Chrome. Needs `npx next start -p 3106` running |

## Turn on the contact form

Copy `.env.example` to `.env` and fill in the four mail settings. On Vercel, add the same four in the project's environment variables.

Without them the site still runs, and the form asks visitors to email directly. The form only works with a mail port that is encrypted from the start, so keep `EMAIL_PORT=465`.

## Change the content

| To change | Edit |
|---|---|
| Name, tagline, email, links, résumé, menu | `src/data/profile.ts` |
| Projects | `src/data/projects.ts` |
| Timeline on the home page | `src/data/journey.ts` |
| Role pages, such as `/experience/1` | `src/data/experience.ts` |
| Skills | `src/data/skills.ts` |
| "About" text and the four facts beside it | `src/components/site/About.tsx` |
| Résumé file | `public/documents/resume_final.pdf` |

Three things to know:

- A project's `id` is its web address (`/projects/1`), so don't renumber projects.
- Roles appear in both `journey.ts` and `experience.ts`. Change dates in both.
- `featured: true` gives a project a large card.

## Where things are

```
src/app/                pages, plus the contact form's mail route
src/components/site/    page sections. HeroScene.tsx is the canvas hero
src/components/ui/      small reusable pieces
src/data/               content
src/app/(classic)/      the current site's pages and its globals.css
src/app/(push)/         the new site, at /push, /work/<project> and /facts until it is finished
src/push/               the new site: words in content.ts and worlds.ts, the 3D in gl/, the sound in sound.ts, buttons and header in ui/
public/push/            still pictures for browsers without WebGL
scripts/check-push.mjs  browser checks for the new site: npm run check:push
public/                 screenshots and the résumé
docs/                   asset log and the redesign proposal
```

## Motion and accessibility

Animations respect the visitor's reduced-motion setting: the intro is hidden, entrances finish instantly, and the hero draws one still frame. The hero also pauses when it is off-screen or the tab is hidden.

## More

- [One Push](docs/superpowers/specs/2026-12-26-one-push-design.md): the design for the new site, being built in phases at `/push`
- [docs/REDESIGN.md](docs/REDESIGN.md): an earlier idea that was turned down, kept for its research
- [docs/ASSETS.md](docs/ASSETS.md): where fonts, images and icons come from, and their licences
- [CLAUDE.md](CLAUDE.md): working notes for Claude Code
