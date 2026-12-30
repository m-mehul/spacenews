---
tags: [space-news, api, nasa]
verified: 2026-10-23
updated: 2026-12-30
---

# API Endpoints

Back to [[Space News - Overview]] · How they're called: [[Architecture]] · History: [[Dev Log]]

Since 2026-12-30 all calls are made server-side by `scripts/fetch-daily.mjs` (GitHub Actions every 3 h, or `npm run data` locally), which writes `public/data/daily.json` for the site. The key comes from `NASA_API_KEY` (a GitHub secret in production, `.env` locally) and falls back to `DEMO_KEY`. The browser never sees it. Endpoints were verified with real requests on **2026-10-23** and re-checked on **2026-12-30**.

## Rate limits

| Key | Limit | Notes |
| --- | --- | --- |
| `DEMO_KEY` | 30 requests/hour and 50/day **per IP** | Fine for a quick look, runs out fast |
| Personal key (free, api.nasa.gov) | 1,000 requests/hour by default | Each response reports `X-RateLimit-Limit` / `X-RateLimit-Remaining` |

The scheduled job makes about 3 api.nasa.gov requests per run (8 runs a day, so roughly 24 a day), however many people visit the site. HTTP 429 is never retried; the affected section keeps the previous run's data.

> [!danger] Never paste responses with `links` into notes or logs
> NeoWs `links.self/next/prev` echo the full request URL **including `api_key`**. The service strips `links` before anything is cached.

---

## APOD: Astronomy Picture of the Day

- **URL:** `GET https://api.nasa.gov/planetary/apod`
- **Params:** `api_key` (required), `date=YYYY-MM-DD` (optional), `start_date`/`end_date`, `count`, `thumbs`
- **Used as:** today's entry (no date). If it fails or returns the logo placeholder, the script uses the APOD post in the nasa.gov news feed (below).
- **Status on 2026-12-30:** ❌ **503 Service Unavailable** on every try, and once a 20 s timeout. The feed fallback served today's APOD ("Geminids Above the Road to a New Year").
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

## nasa.gov news feed (RSS)

- **URL:** `GET https://www.nasa.gov/news-release/feed/`. No key, sends `Access-Control-Allow-Origin: *`, about 220 KB.
- **Returns:** the 10 newest items across nasa.gov and science.nasa.gov, including a daily post titled `APOD: <YYYY Month DD> – <title>` (category `APOD`).
- **Status:** ✅ 200 on 2026-12-30
- **Parsed fields:** `title`, `link`, `pubDate`, `category[]`, `description` (summary), and the first content image from `content:encoded`.
- **Gotchas:**
  - Categories and descriptions are wrapped in `<![CDATA[…]]>`. Unwrap the CDATA before stripping tags, or the whole value disappears.
  - Images in `content:encoded` are `assets.science.nasa.gov/dynamicimage/...?w=20` thumbnails. Replacing the query with `?w=800` (news) or `?w=1600` (APOD) returns a proper size.
  - Some posts' only image is the NASA "meatball" logo, which is skipped; those cards show a placeholder.
- **APOD from the feed:** the post's `<p>` starting with `Explanation:` is the explanation, and the first content image is the picture. `apod.nasa.gov` now redirects to `science.nasa.gov/apod/`.

```json
{
  "title": "Counting Down to 2027: Two",
  "link": "https://science.nasa.gov/earth/earth-observatory/counting-down-to-2027-two/",
  "date": "2026-12-30T05:00:00.000Z",
  "categories": ["Earth Observatory", "Surface Water"],
  "summary": "A plume of sediment swirls into the shape of the number “2” in Lake Skadar on the Balkan Peninsula.",
  "image": "https://assets.science.nasa.gov/dynamicimage/assets/science/esd/eo/images/iotd/2026/counting-down-to-2027-two/countdowntwo_iss062e040353.jpg?w=800"
}
```

---

## Mars Rover Photos: skipped

- **Tested:** `https://api.nasa.gov/mars-photos/api/v1/rovers/curiosity/photos?sol=1000` and `/rovers/perseverance/latest_photos`
- **Result:** ❌ **404 "No such app"** (the Heroku-hosted backend is gone). Treat it as deprecated. Not integrated in Stage 1.
