import type { DailyData, EpicImage } from './types';

/**
 * The browser never calls api.nasa.gov. A scheduled job (scripts/fetch-daily.mjs)
 * fetches NASA's data server-side and publishes it as one static JSON file next
 * to the site, so no API key ships in the bundle and every visitor shares one
 * upstream request.
 */
const DAILY_URL = `${import.meta.env.BASE_URL}data/daily.json`;
const EPIC_ARCHIVE = 'https://epic.gsfc.nasa.gov/archive/natural';
const TIMEOUT_MS = 15_000;

let inflight: Promise<DailyData> | null = null;

/** Fetch today's data file. Concurrent callers share one request. */
export function fetchDaily(): Promise<DailyData> {
  inflight ??= (async () => {
    let res: Response;
    try {
      // no-cache: revalidate with the server so a fresh daily build shows up promptly.
      res = await fetch(DAILY_URL, { cache: 'no-cache', signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch {
      throw new Error("Couldn't reach the Space Hopper data feed. Check your connection.");
    }
    if (!res.ok) {
      throw new Error(
        res.status === 404
          ? "Today's NASA data hasn't been published yet. Run `npm run data` locally."
          : `The data feed returned ${res.status}.`,
      );
    }
    return (await res.json()) as DailyData;
  })().finally(() => {
    inflight = null;
  });
  return inflight;
}

/** Local calendar date as YYYY-MM-DD. */
export function toIsoDate(d: Date = new Date()): string {
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/**
 * Build an EPIC archive image URL from the response's date + image name:
 * https://epic.gsfc.nasa.gov/archive/natural/{yyyy}/{mm}/{dd}/{png|jpg|thumbs}/{image}.{png|jpg}
 * jpg (~200 KB) is used for the gallery; png (~3 MB) is the full-resolution original.
 */
export function getEpicImageUrl(img: EpicImage, format: 'jpg' | 'png' | 'thumbs' = 'jpg'): string {
  const [yyyy, mm, dd] = img.date.slice(0, 10).split('-');
  const ext = format === 'png' ? 'png' : 'jpg';
  return `${EPIC_ARCHIVE}/${yyyy}/${mm}/${dd}/${format}/${img.image}.${ext}`;
}
