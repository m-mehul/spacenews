---
tags: [space-news, stack]
updated: 2026-12-30
---

# Tech Stack

Back to [[Space News - Overview]] · See also [[Architecture]]

| Layer | Choice | Version | Why |
| --- | --- | --- | --- |
| Build | Vite (Rolldown) | 8.3 | Instant dev server; manual chunk groups keep 3D code off the critical path |
| UI | React + TypeScript | 19.2 / 6.0 | Typed API responses end to end |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) | 4.3 | Design tokens in `@theme` (`src/index.css`) |
| 3D | three.js | 0.186 | WebGL renderer |
| 3D in React | @react-three/fiber | 9.8 | Declarative scene graph, `useFrame` |
| 3D helpers | @react-three/drei | 10.7 | `OrbitControls`, `useTexture`, `Preload` |
| State | Zustand (+ `persist`) | 5.0 | Tiny store; persisted cache saves DEMO_KEY quota |
| Lint | oxlint | 1.8x | Fast, includes React hooks/purity rules |
| Fonts | Inter + JetBrains Mono | Google Fonts | Sans for UI, mono for telemetry numbers |
| Texture | NASA Visible Earth "Blue Marble" (land/ocean/ice, 2048×1024) | — | Public domain, stored in `src/assets/textures/` |
| Data job | Node 22 script (`scripts/fetch-daily.mjs`), no dependencies | — | Fetches NASA server-side; key never bundled |
| Hosting | GitHub Pages + GitHub Actions | — | Free for public repos; cron rebuild every 3 h |

## Design language

- Dark "void" background (`#050510`) with glassmorphism cards (`.glass`)
- **One accent colour:** indigo `#6c63ff`, with cyan and green used only for data highlights
- Entrance animations via `IntersectionObserver` (`useInView`); smooth scroll
- `prefers-reduced-motion` disables auto-rotation, parallax and CSS animation

## Bundle (production build)

| Chunk | Size (gzip) | Loaded |
| --- | --- | --- |
| `index` + `react` | ~78 kB | Immediately |
| `HeroScene`, `Earth`, `r3f` | ~66 kB | Lazily, with the hero |
| `three` | ~187 kB | Lazily, with the hero |
| Earth texture | 267 kB | When `Earth` mounts |

`build.chunkSizeWarningLimit` is 800 kB because three.js alone is ~740 kB minified and can't be split further. It's lazy-loaded, so it isn't on the critical path.

## Known upstream warnings

- `THREE.Clock: This module has been deprecated` appears in the console. It comes from @react-three/fiber 9.8 creating a `THREE.Clock` internally, not from app code, and goes away when r3f moves to `THREE.Timer`.
