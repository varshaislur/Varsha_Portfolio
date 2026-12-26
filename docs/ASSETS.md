# Assets and licenses

| Asset | Source | License | Notes |
|---|---|---|---|
| Inter / Inter Display (`src/fonts/*.woff`) | https://rsms.me/inter/ | SIL Open Font License 1.1 | Subset to Latin and bundled locally, so no Google Fonts request at build or run time. Attribution not required; license text must travel with redistributions. |
| Project and role screenshots (`public/images/*.png`) | Your own projects | Yours | Unchanged from the original portfolio. |
| Résumé (`public/documents/resume_final.pdf`) | You | Yours | Linked from the nav, hero and contact section. |
| Lucide icons (`lucide-react`) | https://lucide.dev | ISC | Already a dependency. |
| Hero 3D scene (`HeroScene.tsx`) | Written for this project | Yours | Procedural canvas renderer. No third-party models, textures or Lottie files are used, so nothing needs attribution. |
| Redesign sketches (`docs/redesign/*.webp`) | Drawn for the proposal in `docs/REDESIGN.md` | Yours | Pictures only. They show Anek Latin and Tiro Devanagari Hindi (both SIL Open Font License 1.1); neither font is in this repo yet. |
| Unbounded, Onest (new site, `src/app/(push)/layout.tsx`) | Google Fonts, fetched by `next/font` at build time and served from our own site | SIL Open Font License 1.1 | Titles in Unbounded, everything else in Onest. |
| 3D objects, lettering and still pictures of the new site (`src/push/gl`, `public/push`) | Written for this project, drawn with three.js (MIT) | Yours | No models or textures were downloaded. The stills are captures of the site itself. |
| Sound of the new site (`src/push/sound.ts`) | Written for this project | Yours | Every note is made in the browser with the Web Audio API. There are no recordings or samples. |

No assets were downloaded from Spline, Sketchfab, Poly Haven, BlenderKit, Icons8, LottieFiles, Rive or Unicorn Studio.
If you add any, list the file, URL, license and required attribution in the table above.

## Manual asset opportunities
- `public/og.png` (1200x630): social share image. Then add `images: ["/og.png"]` to `openGraph` in `src/app/layout.tsx` and set `metadataBase` to your domain.
- Technology logos: the skills section uses category icons and text chips. If you want brand logos, add SVGs under `public/tech/` (for example from https://simpleicons.org, CC0) and reference them in `src/data/skills.ts`.
- A real 3D model: export a `.glb` to `public/models/hero.glb` (under 1.5 MB, Draco-compressed). This also needs `three` and `@react-three/fiber`, which are not installed.
