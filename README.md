# Varsha Islur: portfolio

Next.js 15 (App Router), React 19, Tailwind CSS v4, Lucide. No animation or 3D libraries are required.

```bash
npm install
npm run dev      # local development
npm run build    # production build
```

Copy `.env.example` to `.env` and fill in the SMTP values to enable the contact form (`/api/send-email`).

## Where things are
- `src/data/*`: all content (profile, skills, projects, experience, journey). Edit text here.
- `src/components/site/*`: page sections. `HeroScene.tsx` is the 3D hero.
- `src/components/ui/*`: Reveal, Spotlight (cursor glow), Magnetic, DeviceFrame, ButtonLink.
- `src/app/globals.css`: design tokens (colors, type, motion).
- `docs/ASSETS.md`: asset and license log.

## Motion and accessibility
All non-essential motion respects `prefers-reduced-motion`: the intro loader is hidden, reveals and entrance animations resolve instantly, and the 3D scene renders one still frame. The scene also pauses when off-screen or when the tab is hidden, and renders a lighter lattice on small or low-core devices.

## Upgrading the hero to React Three Fiber (optional)
The hero scene is isolated in `HeroScene.tsx` and loaded with `next/dynamic`. To switch to Three.js:
```bash
npm i three @react-three/fiber @react-three/drei
npm i -D @types/three
```
Then replace the default export of `HeroScene.tsx` with an R3F `<Canvas>` (keep the `density` prop and the reduced-motion check). Nothing else changes.
