---
tags: [space-news, project, overview]
codename: Space Hopper
status: Stage 1 complete
repo: https://github.com/m-mehul/spacenews
updated: 2026-10-23
---

# Space News — Overview

**Space News** (codename **Space Hopper**) is a cinematic web dashboard of live space imagery and data from NASA's official open APIs. A full-screen interactive 3D Earth sits on the landing page, with live data sections below it.

## What it shows

| Section | Source | Note |
| --- | --- | --- |
| Hero | Three.js / React Three Fiber | Drag-to-rotate Earth, atmosphere glow, parallax starfield, clickable data nodes |
| Picture of the Day | APOD | Image, video or "other" media, with fallback |
| Near-Earth Asteroids | NeoWs feed | Today's close approaches, sorted by miss distance |
| Earth from Space | EPIC (DSCOVR) | Six frames spread across the latest day |

## Map of notes

- [[Architecture]]: folder layout, data flow, component and state diagrams
- [[Tech Stack]]: libraries and why they were chosen
- [[API Endpoints]]: URLs, parameters, sample responses, rate limits
- [[Dev Log]]: what was built and fixed, including the Antigravity hand-off
- [[Stage 2 Plan]]: Azure hosting plan (not executed)

## Status

- **Stage 1: done.** Local app, NASA integration, 3D landing page, docs, GitHub.
- **Stage 2: planned only.** See [[Stage 2 Plan]].

## Running it

```bash
npm install
cp .env.example .env   # then put your own key in VITE_NASA_API_KEY
npm run dev            # http://localhost:5173
npm run build          # type-check + production bundle in dist/
```

> [!warning] API key visibility
> `VITE_` variables are **inlined into the browser bundle**. Anyone can read `VITE_NASA_API_KEY` in DevTools on the deployed site. That is acceptable for local Stage 1 work, but [[Stage 2 Plan]] moves every NASA call behind an Azure Function so the key stays server-side.
