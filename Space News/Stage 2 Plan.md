---
tags: [space-news, plan, azure]
status: superseded for hosting (GitHub Pages, 2026-12-30); optional
updated: 2026-12-30
---

# Stage 2 Plan: Azure (not executed)

Back to [[Space News - Overview]] · Current design: [[Architecture]] · Endpoints: [[API Endpoints]] · History: [[Dev Log]]

> [!note] Superseded for hosting (2026-12-30)
> The site went online for free on **GitHub Pages** instead (see [[Dev Log]]). The key problem this plan solved, keeping the key out of the browser, is handled by a scheduled GitHub Actions job that fetches NASA data server-side and publishes a static file. Nothing below has been built.
>
> Revisit this plan only if the site needs **live per-request** data or user-specific features that a static file can't provide.

## Why

`VITE_NASA_API_KEY` is compiled into the JavaScript bundle. Once the site is public, anyone can copy the key from DevTools and spend its quota. Stage 2 moves every NASA call behind a server-side proxy so the key never reaches the browser.

## Target shape

```mermaid
flowchart LR
  U[Browser] -->|static assets| SWA[Azure Static Web Apps]
  U -->|/api/apod, /api/neo, /api/epic| FN[Azure Functions<br/>managed API]
  FN -->|api_key from app settings / Key Vault| NASA[(api.nasa.gov)]
  FN <--> C[(Cache: in-memory or Table Storage)]
  U -->|EPIC images, no key| EPIC[(epic.gsfc.nasa.gov)]
```

## Steps

1. **Static Web Apps.** Host `dist/` and connect the GitHub repo so pushes to `main` build and deploy.
2. **Functions proxy.** HTTP functions `apod`, `neo` and `epic` mirror the current `services/nasa.ts` calls. Each:
   - reads the key from an app setting (`NASA_API_KEY`, no `VITE_` prefix), ideally a Key Vault reference
   - validates and whitelists query params (`date`, `start_date`, `end_date`)
   - strips `links` and any field that echoes the key
   - sets `Cache-Control` (APOD about 3 h, NeoWs about 1 h, EPIC about 3 h) and caches server-side, so many visitors share one upstream call
   - passes upstream 429/5xx through as typed JSON errors the existing `ErrorFallback` already understands
3. **Front end.** Point `BASE` in `services/nasa.ts` at `/api`, drop `api_key` from the client, and delete `VITE_NASA_API_KEY` from `.env`/`.env.example`. The store, TTLs and UI stay unchanged.
4. **Key rotation.** Generate a fresh NASA key for production, since the Stage 1 key has lived in a browser bundle during development.
5. **Hardening.** CORS limited to the site origin, basic per-IP throttling in the function, Application Insights for errors and quota.
6. **Optional.** Custom domain and HTTPS via SWA, plus a preview environment per pull request.

## Done when

- No NASA key appears in any built asset (`grep` of `dist/` is empty).
- All three sections work through `/api/*`.
- Quota usage is visible in Application Insights.
