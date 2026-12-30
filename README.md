# Space News · Space Hopper

A cinematic dashboard of live space imagery and data from NASA's open APIs, built around an interactive 3D Earth.

**Live site:** https://m-mehul.github.io/spacenews/ (refreshed with NASA's latest data every 3 hours)

- **Hero:** drag-to-rotate Earth with atmosphere glow, a parallax starfield, and floating data nodes that jump to each section
- **Picture of the Day:** NASA APOD
- **Latest from NASA:** today's stories from the nasa.gov news feed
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
NASA_API_KEY=your_key_here
```

Without a key the data script falls back to `DEMO_KEY` (about 30 requests/hour per IP).

```bash
npm run data      # fetch today's NASA data into public/data/daily.json
npm run dev       # http://localhost:5173 (refreshes the data if it's over an hour old)
npm run build     # type-check + production build in dist/
npm run preview   # serve the production build
npm run lint      # oxlint
```

## How the daily data works

The browser never calls NASA. `scripts/fetch-daily.mjs` runs in Node, fetches APOD, NeoWs, EPIC and the nasa.gov news feed, and writes one static file, `data/daily.json`, that the site reads. If a NASA source is down, that section keeps the previous run's data; if the APOD API is down, the APOD comes from the daily APOD post in the nasa.gov feed.

> **Security note:** the key is only read by the Node script (`NASA_API_KEY`, no `VITE_` prefix), so it is never in the browser bundle. Locally it lives in the git-ignored `.env`; in production it is a GitHub Actions secret.

## Deployment (GitHub Pages, free)

`.github/workflows/deploy.yml` builds and deploys on every push to `main`, every 3 hours, and on demand (Actions → *Deploy to GitHub Pages* → *Run workflow*). One-time setup in the repo's settings:

1. **Settings → Secrets and variables → Actions → New repository secret:** `NASA_API_KEY` = your key
2. **Settings → Pages → Build and deployment → Source:** *GitHub Actions*

The job refuses to deploy if the key ever appears in `dist/`.

## Tech stack

| Area | Tools |
| --- | --- |
| App | React 19, TypeScript, Vite 8 |
| Styling | Tailwind CSS v4 |
| 3D | three.js, @react-three/fiber, @react-three/drei |
| State | Zustand (persisted cache) |
| Data | NASA APOD, NeoWs, EPIC, nasa.gov news RSS |
| Hosting | GitHub Pages + scheduled GitHub Actions |
| Lint | oxlint |

## Project structure

```text
scripts/
  fetch-daily.mjs   server-side NASA fetch → public/data/daily.json
.github/workflows/
  deploy.yml        build + deploy to GitHub Pages every 3 hours
src/
  pages/        HomePage (hero + sections)
  scenes/       3D: HeroScene, Earth, Starfield, DataNode, DragRotate
  components/   UI sections, error/skeleton states, navbar, footer
  store/        Zustand store with cache + loaders
  services/     daily data client + EPIC URL builder
  hooks/        useInView, useSceneQuality
  assets/       Earth texture (NASA Blue Marble, public domain)
```

Design notes, API details and the dev log live in the Obsidian notes under [`Space News/`](./Space%20News/).

## Credits

- Data and imagery: [NASA Open APIs](https://api.nasa.gov), [EPIC / DSCOVR](https://epic.gsfc.nasa.gov)
- Earth texture: NASA Visible Earth, *Blue Marble* (public domain)
