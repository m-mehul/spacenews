# Space News · Space Hopper

A cinematic dashboard of live space imagery and data from NASA's open APIs, built around an interactive 3D Earth.

- **Hero:** drag-to-rotate Earth with atmosphere glow, a parallax starfield, and floating data nodes that jump to each section
- **Picture of the Day:** NASA APOD
- **Near-Earth Asteroids:** today's close approaches from NeoWs, sorted by miss distance
- **Earth from Space:** the latest DSCOVR EPIC images

## Screenshots

_Screenshots coming soon._

<!-- Add images to docs/screenshots/ and link them here, e.g. ![Hero](docs/screenshots/hero.png) -->

## Getting started

Requirements: Node 20+ and npm.

```bash
git clone https://github.com/m-mehul/spacenews.git
cd spacenews
npm install
cp .env.example .env
```

Get a free key at [api.nasa.gov](https://api.nasa.gov) and put it in `.env`:

```bash
VITE_NASA_API_KEY=your_key_here
```

Without a key the app falls back to `DEMO_KEY` (about 30 requests/hour per IP). Responses are cached in localStorage to save quota.

```bash
npm run dev       # http://localhost:5173
npm run build     # type-check + production build in dist/
npm run preview   # serve the production build
npm run lint      # oxlint
```

> **Security note:** variables prefixed with `VITE_` are embedded in the browser bundle, so a deployed build exposes the key. This is fine for local development. Stage 2 moves all NASA calls behind an Azure Function so the key stays server-side. Never commit `.env` (it is git-ignored).

## Tech stack

| Area | Tools |
| --- | --- |
| App | React 19, TypeScript, Vite 8 |
| Styling | Tailwind CSS v4 |
| 3D | three.js, @react-three/fiber, @react-three/drei |
| State | Zustand (persisted cache) |
| Data | NASA APOD, NeoWs, EPIC |
| Lint | oxlint |

## Project structure

```text
src/
  pages/        HomePage (hero + sections)
  scenes/       3D: HeroScene, Earth, Starfield, DataNode, DragRotate
  components/   UI sections, error/skeleton states, navbar, footer
  store/        Zustand store with cache + loaders
  services/     typed NASA API client
  hooks/        useInView, useSceneQuality
  assets/       Earth texture (NASA Blue Marble, public domain)
```

Design notes, API details and the dev log live in the Obsidian notes under [`Space News/`](./Space%20News/).

## Credits

- Data and imagery: [NASA Open APIs](https://api.nasa.gov), [EPIC / DSCOVR](https://epic.gsfc.nasa.gov)
- Earth texture: NASA Visible Earth, *Blue Marble* (public domain)
