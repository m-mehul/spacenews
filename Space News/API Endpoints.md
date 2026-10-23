---
tags: [space-news, api, nasa]
verified: 2026-10-23
updated: 2026-10-23
---

# API Endpoints

Back to [[Space News - Overview]] · How they're called: [[Architecture]] · History: [[Dev Log]]

All calls go through `src/services/nasa.ts`. The key comes from `VITE_NASA_API_KEY` (falls back to `DEMO_KEY`). Every endpoint below was verified with a real request on **2026-10-23** before the UI depended on it.

## Rate limits

| Key | Limit | Notes |
| --- | --- | --- |
| `DEMO_KEY` | 30 requests/hour and 50/day **per IP** | Fine for a quick look, runs out fast |
| Personal key (free, api.nasa.gov) | 1,000 requests/hour by default | Each response reports `X-RateLimit-Limit` / `X-RateLimit-Remaining` |

The app reads `X-RateLimit-Remaining` after each call and shows it in the footer ("QUOTA"). Responses are cached in the Zustand store and persisted to localStorage, so normal browsing makes at most about 3 requests per endpoint TTL. HTTP 429 becomes a friendly "rate limit reached" message and is never retried.

> [!danger] Never paste responses with `links` into notes or logs
> NeoWs `links.self/next/prev` echo the full request URL **including `api_key`**. The service strips `links` before anything is cached.

---

## APOD: Astronomy Picture of the Day

- **URL:** `GET https://api.nasa.gov/planetary/apod`
- **Params:** `api_key` (required), `date=YYYY-MM-DD` (optional), `start_date`/`end_date`, `count`, `thumbs`
- **Used as:** no date first; on any non-429 failure, retry with yesterday's date.
- **Status on 2026-10-23:** ⚠️ **flaky and degraded.**
  - About half of requests return `500 {"code":500,"msg":"Internal Service Error"}`. The client's retries absorb this.
  - Successful responses currently carry a placeholder: `title: "NASA Science"` and `url`/`hdurl` pointing at a 121 px NASA logo, with the same explanation for every date. The UI detects images narrower than 400 px and shows an "Open it on apod.nasa.gov" card instead of a stretched logo.
  - `thumbs=true` returned 500 during testing, so it isn't used.

```json
{
  "date": "2026-10-15",
  "title": "NASA Science",
  "explanation": "Looking toward the north from Mullion, New South Wales, Australia, the Andromeda Galaxy …",
  "media_type": "image",
  "url": "https://science.nasa.gov/wp-content/themes/nasa-child/assets/images/nasa-logo@2x.png",
  "hdurl": "https://science.nasa.gov/wp-content/themes/nasa-child/assets/images/nasa-logo@2x.png",
  "service_version": "v1"
}
```

Normal responses may also include `copyright`. `media_type` can be `image`, `video` (YouTube/Vimeo embed URL) or `other`.

---

## NeoWs: Near Earth Object Web Service (feed)

- **URL:** `GET https://api.nasa.gov/neo/rest/v1/feed`
- **Params:** `start_date`, `end_date` (max 7-day span), `api_key`
- **Used as:** `start_date = end_date =` today's **local** date
- **Status:** ✅ 200, 5 objects on 2026-10-23

```json
{
  "element_count": 5,
  "near_earth_objects": {
    "2026-10-23": [
      {
        "id": "3389488",
        "name": "(2007 UP6)",
        "nasa_jpl_url": "https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=3389488",
        "absolute_magnitude_h": 23.0,
        "estimated_diameter": {
          "meters": { "estimated_diameter_min": 66.77, "estimated_diameter_max": 149.29 }
        },
        "is_potentially_hazardous_asteroid": false,
        "close_approach_data": [
          {
            "close_approach_date": "2026-10-23",
            "close_approach_date_full": "2026-Oct-23 22:38",
            "relative_velocity": { "kilometers_per_second": "11.18", "kilometers_per_hour": "40248.61" },
            "miss_distance": { "lunar": "89.74", "kilometers": "34512866.51" },
            "orbiting_body": "Earth"
          }
        ]
      }
    ]
  }
}
```

(`links` and the feet/miles units are omitted here.)

---

## EPIC: Earth Polychromatic Imaging Camera (natural colour)

- **URL:** `GET https://api.nasa.gov/EPIC/api/natural`. Returns the most recent day's images, about 13 frames.
- **Other routes:** `/EPIC/api/natural/date/YYYY-MM-DD`, `/EPIC/api/natural/available` (list of dates)
- **Status:** ✅ 200. The latest set was 2026-10-20; EPIC usually runs a few days behind.

```json
[
  {
    "identifier": "20261020003633",
    "caption": "This image was taken by NASA's EPIC camera onboard the NOAA DSCOVR spacecraft",
    "image": "epic_1b_20261020003633",
    "version": "04",
    "date": "2026-10-20 00:31:45",
    "centroid_coordinates": { "lat": -0.65918, "lon": 160.3125 },
    "coords": { "centroid_coordinates": { "lat": -0.65918, "lon": 160.3125 } }
  }
]
```

### Building image URLs

The image URL is built from the response's `date` (`YYYY/MM/DD`) and `image` name:

```text
https://epic.gsfc.nasa.gov/archive/natural/{YYYY}/{MM}/{DD}/{format}/{image}.{ext}
```

| format | ext | Size (tested) | Used for |
| --- | --- | --- | --- |
| `png` | png | ~2.8 MB, 2048² | Click-through full resolution |
| `jpg` | jpg | ~218 KB, 1080² | Gallery cards |
| `thumbs` | jpg | ~6 KB | Not used |

All three returned 200 for `epic_1b_20261020003633`, and the gallery loaded all six images (1080 px) in the browser. The direct `epic.gsfc.nasa.gov` archive needs no key, so image URLs never expose it. (`api.nasa.gov/EPIC/archive/...` also works but requires `api_key`.)

`date` is UTC, and the UI parses it as `YYYY-MM-DDTHH:mm:ssZ`.

---

## Mars Rover Photos: skipped

- **Tested:** `https://api.nasa.gov/mars-photos/api/v1/rovers/curiosity/photos?sol=1000` and `/rovers/perseverance/latest_photos`
- **Result:** ❌ **404 "No such app"** (the Heroku-hosted backend is gone). Treat it as deprecated. Not integrated in Stage 1.
