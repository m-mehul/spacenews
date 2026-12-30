---
tags: [space-news, project, overview]
codename: Space Hopper
status: Live on GitHub Pages
repo: https://github.com/m-mehul/spacenews
updated: 2026-12-30
live: https://m-mehul.github.io/spacenews/
---

# Space News — Overview

**Space News** (codename **Space Hopper**) is a cinematic web dashboard of live space imagery and data from NASA's official open APIs. A full-screen interactive 3D Earth sits on the landing page, with live data sections below it.

## What it shows

| Section | Source | Note |
| --- | --- | --- |
| Hero | Three.js / React Three Fiber | Drag-to-rotate Earth, atmosphere glow, parallax starfield, clickable data nodes |
| Picture of the Day | APOD | Image, video or "other" media; falls back to the nasa.gov feed's APOD post |
| Latest from NASA | nasa.gov news RSS | Seven newest stories with image, category and summary |
| Near-Earth Asteroids | NeoWs feed | Today's close approaches, sorted by miss distance |
| Earth from Space | EPIC (DSCOVR) | Six frames spread across the latest day |

## Map of notes

- [[Architecture]]: folder layout, data flow, component and state diagrams
- [[Tech Stack]]: libraries and why they were chosen
- [[API Endpoints]]: URLs, parameters, sample responses, rate limits
- [[Dev Log]]: what was built and fixed, including the Antigravity hand-off
- [[Stage 2 Plan]]: Azure hosting plan (not executed)

## Status

- **Stage 1: done (2026-10-23).** Local app, NASA integration, 3D landing page, docs, GitHub.
- **Online: done (2026-12-30).** Free hosting on GitHub Pages at https://m-mehul.github.io/spacenews/. A scheduled GitHub Actions job fetches NASA's data every 3 hours and redeploys, so the site updates daily by itself. See [[Architecture]] and [[Dev Log]].
- **Azure plan:** no longer needed for hosting; kept as an option in [[Stage 2 Plan]].

## Running it

```bash
npm install
cp .env.example .env   # then put your own key in NASA_API_KEY
npm run data           # fetch today's NASA data (dev/build also do this when it's stale)
npm run dev            # http://localhost:5173
npm run build          # type-check + production bundle in dist/
```

> [!success] API key stays server-side
> In Stage 1 the key was a `VITE_` variable, which Vite inlines into the browser bundle. Since 2026-12-30 the browser never calls NASA: a Node script reads `NASA_API_KEY` (a GitHub Actions secret in production) and publishes a static `data/daily.json`. The deploy job fails if the key ever appears in the built files.
