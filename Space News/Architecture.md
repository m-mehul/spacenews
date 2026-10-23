---
tags: [space-news, architecture]
updated: 2026-10-23
---

# Architecture

Back to [[Space News - Overview]] · Libraries in [[Tech Stack]] · Endpoints in [[API Endpoints]]

## Folder structure

```text
spacenews/                      ← repo root (this vault folder)
├── index.html                  fonts, meta, #root
├── vite.config.ts              Tailwind plugin + vendor chunk groups
├── .env / .env.example         VITE_NASA_API_KEY (.env is git-ignored)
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
    │   ├── ApodSection, AsteroidsSection, EpicSection
    │   ├── ErrorFallback (+ StaleNotice), Skeletons
    │   └── SceneErrorBoundary  static backdrop if WebGL fails
    ├── store/
    │   └── useSpaceStore.ts    Zustand store, persisted cache, loaders
    ├── services/
    │   ├── nasa.ts             typed fetchers, retries, rate-limit tracking, EPIC URL builder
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
  subgraph Browser
    S[Section component] -- "useEffect → loadX()" --> Z[(Zustand store)]
    Z -- "fresh cache?" --> S
    Z -- "stale / empty" --> SV[services/nasa.ts]
    SV -- "fetch + api_key" --> API[(api.nasa.gov)]
    API -- "JSON + X-RateLimit-*" --> SV
    SV -- "typed data / NasaApiError" --> Z
    Z <-- "persist" --> LS[(localStorage<br/>space-hopper-cache)]
    S -- "img src" --> EPICARC[(epic.gsfc.nasa.gov archive)]
  end
```

1. Each section calls its loader on mount (`loadApod`, `loadAsteroids`, `loadEpic`).
2. The store skips the network if the cached entry is still fresh (APOD 3 h, NeoWs 1 h and same calendar day, EPIC 3 h). In-flight guards stop React StrictMode from firing duplicate requests.
3. `nasaFetch` adds the key, applies a 15 s timeout, and retries 5xx, network and timeout failures twice with backoff. It never retries 429. It records `X-RateLimit-Remaining`.
4. Errors become a `NasaApiError` with a `kind` (`rate-limit`, `timeout`, `network`, `http`). Messages never include the URL, because the URL carries the key.
5. If a refresh fails but cached data exists, the section keeps showing it with an **OFFLINE** notice. With no data, it shows `ErrorFallback` with a retry button.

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
  HomePage --> AS2[AnimatedSection] --> AsteroidsSection
  HomePage --> AS3[AnimatedSection] --> EpicSection
  HomePage --> Footer
  ApodSection & AsteroidsSection & EpicSection --> ErrorFallback & Skeletons & SectionHeader
```

## State shape

```mermaid
classDiagram
  class SpaceState {
    apod: ApodData | null
    apodLoading: boolean
    apodError: string | null
    loadApod(force?)
    asteroids: NeoAsteroid[]
    asteroidsCount: number
    asteroidsDate: string | null
    asteroidsLoading: boolean
    asteroidsError: string | null
    loadAsteroids(force?)
    epicImages: EpicImage[]
    epicLoading: boolean
    epicError: string | null
    loadEpic(force?)
    fetchedAt: apod|neo|epic → ms
    rateLimit: limit, remaining
    loadAll()
  }
  note for SpaceState "Persisted: data, fetchedAt, rateLimit.\nNot persisted: loading/error flags."
```

## 3D scene notes

- **Loading:** `HeroScene` is `React.lazy`, so three.js isn't in the first bundle. `Earth` calls `onReady` once its texture has loaded, which fades the loader. An 8 s timeout guarantees the loader never sticks.
- **Device tiers** (`useSceneQuality`): "low" means width ≤ 768 px, ≤ 4 CPU cores, ≤ 4 GB memory or Save-Data. Low tier uses 700 stars instead of 2,200, DPR up to 1.25 instead of 2, 40 sphere segments instead of 64, and no MSAA.
- **Portrait fit:** `FitToViewport` scales the globe group by aspect ratio and moves data nodes above and below the Earth.
- **Touch:** OrbitControls sets `touch-action: none`, which blocked page scrolling on phones. Touch devices use `DragRotate` (horizontal spin with inertia) and the canvas uses `touch-action: pan-y`.
- **Performance:** `frameloop` switches to `"never"` while the hero is scrolled out of view.
- **Labels:** canvas-texture sprites, not drei `<Html>`. Under React 19 the DOM overlays logged "synchronously unmount a root" errors.
