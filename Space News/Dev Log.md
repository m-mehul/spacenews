---
tags: [space-news, devlog]
updated: 2026-10-23
---

# Dev Log

Back to [[Space News - Overview]] · [[Architecture]] · [[API Endpoints]] · [[Tech Stack]] · Next: [[Stage 2 Plan]]

## 2026-10-07: Antigravity session (incomplete)

Antigravity scaffolded the project and ran out of tokens before finishing. It never ran `git init`, never created a README (it left the Vite template one), and wrote no Obsidian notes.

## 2026-10-23: Stage 1 audit and completion (Claude Code)

### Audit: what was found

| Stage 1 item | Status found | Notes |
| --- | --- | --- |
| Vite + React + TS + Tailwind v4 + three/r3f/drei + Zustand | ✅ Done | `npm install` clean, 0 vulnerabilities |
| Folder structure | 🟡 Partial | No `pages/`; unused template files (`App.css`, `hero.png`, `react.svg`, `vite.svg`, `icons.svg`) |
| `npm run dev` | ✅ Done | Starts in ~230 ms |
| `npm run build` | 🟡 Partial | Passed with 2 warnings: CSS `@import` order, 938 kB chunk. oxlint: 6 warnings |
| Service layer (APOD/NeoWs/EPIC) | 🟡 Partial | Typed fetchers and 429 message existed. No retries (APOD 500s often), no rate-limit tracking, error text could carry URL context |
| Zustand cache | 🟡 Partial | In-memory only (lost on reload), no in-flight guard (StrictMode doubled requests) |
| EPIC URL building | ✅ Done | Correct, but used the 2.8 MB PNG per card |
| Mars Rover | ❌ Missing | Endpoint is dead (404), so skipped by design |
| Fallback UI | 🟡 Partial | Error card existed; no handling for APOD `other` media, failed images, or stale cache |
| 3D Earth, drag, auto-rotate, glow | ✅ Done | |
| Starfield mouse parallax | ❌ Missing | Only slow rotation |
| Mobile and low-power quality | ❌ Missing | Fixed 1,800 stars and DPR 1.5; Earth wider than phone screens; OrbitControls blocked page scroll on touch |
| Lazy 3D and loading screen | 🟡 Partial | Lazy-loaded, but the loader was a fixed 1.8 s timer, unrelated to readiness |
| Glass design, spacing | 🔴 Broken | Global `* { padding: 0; margin: 0 }` in `index.css` was unlayered and overrode every Tailwind `p-*`/`m-*` utility, so cards had no padding |
| Data node labels | 🔴 Broken | drei `<Html>` threw React 19 "synchronously unmount a root" errors ×3; labels clipped at viewport edges |
| Texture provenance | 🟡 Partial | Blue Marble lookalike, source not recorded |
| `.env` / `.gitignore` / `.env.example` | ✅ Done | `.env` ignored, example has placeholder only |
| Git / GitHub | ❌ Missing | Not a git repo, no remote |
| README | 🔴 Broken | Vite template boilerplate |
| Obsidian notes | ❌ Missing | Only Obsidian's default `Welcome.md` |

### What I changed and why

Nothing was rewritten from scratch. Every change was a targeted fix or addition.

1. **Styles (`fix(styles)`).** Removed the duplicate global reset that zeroed Tailwind spacing; Tailwind's preflight already does it. Moved Google Fonts from a CSS `@import` to `<link>` tags in `index.html`, which fixed the build warning. Added `prefers-reduced-motion` styles, a real `<title>` and a meta description.
2. **Services and store (`feat(services)`).**
   - `NasaApiError` with a `kind`, plus 2 retries with backoff for 5xx, network and timeout errors. Rate-limit headers are tracked.
   - APOD falls back to yesterday's date.
   - NeoWs `links` are stripped because they contain the key. The local date is used.
   - EPIC cards use the JPG (~218 KB) instead of the PNG (~2.8 MB).
   - The store persists to localStorage with per-endpoint TTLs and in-flight guards.
3. **Sections (`feat(ui)`).**
   - Headers always render.
   - Cached data stays on screen with an OFFLINE notice when a refresh fails.
   - APOD handles video, `other` media and placeholder images.
   - EPIC shows six frames spread across the day, UTC-correct times, an image error state, and links to the full-resolution PNG.
   - NeoWs shows a hazardous count and an empty-day message.
   - The footer shows remaining API quota.
4. **Hero (`feat(hero)`).**
   - Device quality tiers via `useSceneQuality`.
   - Seeded starfield with colour variation and mouse parallax.
   - NASA Blue Marble 2048 texture, downloaded from eoimages.gsfc.nasa.gov (public domain), with axial tilt.
   - Portrait fit, and `DragRotate` for touch so the page still scrolls.
   - Sprite labels replace drei `<Html>`.
   - Rendering pauses off-screen, and a WebGL error boundary shows a static backdrop.
   - The loader is tied to Earth readiness, with an 8 s safety timeout.
   - The page moved to `src/pages/HomePage.tsx`.
5. **Build (`chore`).** Rolldown chunk groups for react, three and r3f. The entry no longer preloads three.js, so first load is about 78 kB gzip. The size warning limit is 800 kB, just above three.js itself. Template leftovers removed.
6. **Docs (`docs`).** README plus these notes.

### Issues hit along the way

- **APOD API degraded upstream.** Intermittent 500s, and when it succeeds it returns `title: "NASA Science"` with a NASA-logo URL for every date. This isn't fixable client-side, so the UI detects images under 400 px and links to apod.nasa.gov. Re-check later; see [[API Endpoints]].
- **Mars Rover Photos API is dead.** It returns 404 "No such app" for every route, so it's skipped.
- **Chunk grouping pulled React into the r3f chunk.** The entry then preloaded all of three.js. Fixed with a higher-priority `react` group.
- **Canvas texture resize.** Redrawing a sprite label into a resized canvas is unsafe with WebGL2 texture storage, so each label creates a fresh `CanvasTexture` once the web font is ready.
- **Comment containing `*/`.** A CSS comment mentioning `p-*/m-*` would have closed itself early. Reworded.
- **Browser check quirk.** In the hidden in-app browser pane, `requestAnimationFrame` doesn't fire, so R3F appeared to hang until a screenshot forced a frame. This is an environment artifact, not an app bug; with frames forced, the scene rendered correctly at desktop size and at 375×812.
- **Console:** only the upstream `THREE.Clock` deprecation warning from r3f remains (see [[Tech Stack]]).

### Verification

- `npm run lint` shows 0 warnings, and `npm run build` is clean with no warnings.
- Browser checks: hero (Earth, glow, stars, three labelled nodes) at desktop size and at 375×812 mobile; no horizontal scroll; APOD fallback card; 5 asteroid cards; 6 EPIC images, all loaded at 1080 px.
- A secret scan of the working tree, index, commit messages and full history ran before every commit: clean.
