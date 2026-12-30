---
tags: [space-news, architecture]
updated: 2026-12-30
---

# Architecture

Back to [[Space News - Overview]] · Libraries in [[Tech Stack]] · Endpoints in [[API Endpoints]]

## Folder structure

```text
spacenews/                      ← repo root (this vault folder)
├── index.html                  fonts, meta, #root
├── vite.config.ts              Tailwind plugin, vendor chunk groups, BASE_PATH for Pages
├── .env / .env.example         NASA_API_KEY for the data script (.env is git-ignored)
├── scripts/fetch-daily.mjs     server-side NASA fetch → public/data/daily.json
├── .github/workflows/deploy.yml  build + deploy to GitHub Pages, every 3 h
├── public/data/daily.json      generated, git-ignored
├── Space News/                 Obsidian notes (this folder)
└── src/
    ├── main.tsx                React root (StrictMode)
    ├── App.tsx                 → pages/HomePage
    ├── index.css               Tailwind import, @theme tokens, glass/skeleton utilities
    ├── pages/
    │   └── HomePage.tsx        loader overlay, hero, sections, footer
    ├── scenes/                 everything inside the <Canvas>
    │   ├── HeroScene.tsx       Canvas, lights, controls, viewport fit, off-screen pause
    │   ├── Earth.tsx           textured sphere + atmosphere shader
    │   ├── Starfield.tsx       seeded points + mouse parallax
    │   ├── DataNode.tsx        floating octahedron + sprite label → scrolls to section
    │   └── DragRotate.tsx      touch drag-to-spin that keeps vertical page scroll
    ├── components/             DOM UI
    │   ├── Navbar, Footer, SectionHeader, AnimatedSection, LoadingScreen
    │   ├── ApodSection, NewsSection, AsteroidsSection, EpicSection
    │   ├── ErrorFallback (+ StaleNotice), Skeletons
    │   └── SceneErrorBoundary  static backdrop if WebGL fails
    ├── store/
    │   └── useSpaceStore.ts    Zustand store: loadDaily(), per-section errors, persisted cache
    ├── services/
    │   ├── nasa.ts             fetchDaily() for data/daily.json, EPIC URL builder
    │   ├── types.ts            response types
    │   └── index.ts            barrel
    ├── hooks/
    │   ├── useInView.ts        entrance animations
    │   └── useSceneQuality.ts  device tier → star count, DPR, sphere detail, touch, reduced motion
    └── assets/textures/
        └── earth_blue_marble_2048.jpg
```

## Data flow

```mermaid
flowchart LR
  subgraph GitHub Actions ["GitHub Actions (every 3 h, on push, on demand)"]
    J[scripts/fetch-daily.mjs] -- "api_key from secret" --> API[(api.nasa.gov<br/>APOD · NeoWs · EPIC)]
    J --> RSS[(nasa.gov news RSS)]
    J -. "section failed? keep previous" .-> LIVE[(live daily.json)]
    J --> D[public/data/daily.json]
    D --> B[vite build] --> P[(GitHub Pages)]
  end
  subgraph Browser
    S[Section component] -- "loadDaily()" --> Z[(Zustand store)]
    Z -- "fetch data/daily.json" --> P
    Z <-- "persist" --> LS[(localStorage)]
    S -- "img src" --> IMG[(NASA image CDNs<br/>epic.gsfc · assets.science.nasa.gov)]
  end
```

1. **Server side, on a schedule.** The workflow runs `npm run build`, whose `prebuild` step runs `scripts/fetch-daily.mjs`. The script fetches all four sources in parallel, with 3 tries each and a 20 s timeout.
2. **APOD fallback chain:** APOD API → the "APOD: <date> – <title>" post in the nasa.gov feed (image requested at 1600 px via `?w=`) → the previous run's APOD.
3. **Per-section fallback:** any other failed source keeps the previous run's section, taken from the live site (`PREVIOUS_DATA_URL`) in CI or the local file otherwise. `updatedAt` records when each section last refreshed.
4. **Key safety:** the script strips NeoWs `links` (they echo the key), refuses to write a file containing the key, and the workflow refuses to deploy if `dist/` contains it.
5. **Browser:** each section calls `loadDaily()`. Concurrent calls share one request; it re-checks at most every 10 minutes and revalidates with `cache: 'no-cache'`. Data is persisted, so a revisit renders instantly and works offline.
6. **Staleness:** a section missing from the file shows `ErrorFallback`. A section NASA hasn't refreshed for 30 h shows a **CACHED** notice above the data.

## Component tree

```mermaid
flowchart TD
  App --> HomePage
  HomePage --> LoadingScreen
  HomePage --> Navbar
  HomePage --> SEB[SceneErrorBoundary]
  SEB --> HeroScene
  HeroScene --> Starfield
  HeroScene --> Fit[FitToViewport]
  Fit --> DR{touch?}
  DR -- yes --> DragRotate --> Earth & DataNode
  DR -- no --> Earth2[Earth] & DataNode2[DataNode]
  HeroScene -- "desktop" --> OrbitControls
  HomePage --> AS1[AnimatedSection] --> ApodSection
  HomePage --> AS4[AnimatedSection] --> NewsSection
  HomePage --> AS2[AnimatedSection] --> AsteroidsSection
  HomePage --> AS3[AnimatedSection] --> EpicSection
  HomePage --> Footer
  ApodSection & NewsSection & AsteroidsSection & EpicSection --> ErrorFallback & Skeletons & SectionHeader
```

## State shape

```mermaid
classDiagram
  class SpaceState {
    apod: ApodData | null
    asteroids: NeoAsteroid[]
    asteroidsCount: number
    asteroidsDate: string | null
    epicImages: EpicImage[]
    news: NewsItem[]
    generatedAt: string | null
    loading: boolean
    errors: apod|neo|epic|news → string | null
    fetchedAt: number | null
    loadDaily(force?)
  }
  note for SpaceState "Persisted: data + generatedAt.\nNot persisted: loading, errors, fetchedAt."
```

## 3D scene notes

- **Loading:** `HeroScene` is `React.lazy`, so three.js isn't in the first bundle. `Earth` calls `onReady` once its texture has loaded, which fades the loader. An 8 s timeout guarantees the loader never sticks.
- **Device tiers** (`useSceneQuality`): "low" means width ≤ 768 px, ≤ 4 CPU cores, ≤ 4 GB memory or Save-Data. Low tier uses 700 stars instead of 2,200, DPR up to 1.25 instead of 2, 40 sphere segments instead of 64, and no MSAA.
- **Portrait fit:** `FitToViewport` scales the globe group by aspect ratio (capped at 0.55 in portrait so all four nodes fit on tablets) and moves data nodes above and below the Earth.
- **Touch:** OrbitControls sets `touch-action: none`, which blocked page scrolling on phones. Touch devices use `DragRotate` (horizontal spin with inertia) and the canvas uses `touch-action: pan-y`.
- **Performance:** `frameloop` switches to `"never"` while the hero is scrolled out of view.
- **Labels:** canvas-texture sprites, not drei `<Html>`. Under React 19 the DOM overlays logged "synchronously unmount a root" errors.
