import type {
  ApodData,
  EpicImage,
  NasaErrorKind,
  NeoFeedResponse,
  RateLimitInfo,
} from './types';

const API_KEY: string = import.meta.env.VITE_NASA_API_KEY || 'DEMO_KEY';
const BASE = 'https://api.nasa.gov';
const EPIC_ARCHIVE = 'https://epic.gsfc.nasa.gov/archive/natural';

const TIMEOUT_MS = 15_000;
const MAX_RETRIES = 2;

export const isDemoKey = API_KEY === 'DEMO_KEY';

/** Error thrown by every service call. Messages never contain the request URL (it holds the key). */
export class NasaApiError extends Error {
  readonly kind: NasaErrorKind;
  readonly status?: number;

  constructor(message: string, kind: NasaErrorKind, status?: number) {
    super(message);
    this.name = 'NasaApiError';
    this.kind = kind;
    this.status = status;
  }
}

let rateLimit: RateLimitInfo = { limit: null, remaining: null };

/** Quota reported by the last api.nasa.gov response. */
export function getRateLimit(): RateLimitInfo {
  return rateLimit;
}

function readRateLimit(res: Response) {
  const limit = res.headers.get('X-RateLimit-Limit');
  const remaining = res.headers.get('X-RateLimit-Remaining');
  if (limit !== null || remaining !== null) {
    rateLimit = {
      limit: limit !== null ? Number(limit) : rateLimit.limit,
      remaining: remaining !== null ? Number(remaining) : rateLimit.remaining,
    };
  }
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchOnce<T>(path: string, params: Record<string, string>, label: string): Promise<T> {
  const query = new URLSearchParams({ ...params, api_key: API_KEY });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    let res: Response;
    try {
      res = await fetch(`${BASE}${path}?${query}`, { signal: controller.signal });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new NasaApiError(`${label} timed out after ${TIMEOUT_MS / 1000}s.`, 'timeout');
      }
      throw new NasaApiError(`${label} is unreachable. Check your connection.`, 'network');
    }

    readRateLimit(res);

    if (res.status === 429) {
      throw new NasaApiError(
        isDemoKey
          ? `NASA rate limit reached for ${label}. DEMO_KEY allows about 30 requests per hour, so add your own key to .env.`
          : `NASA rate limit reached for ${label}. Try again in a little while.`,
        'rate-limit',
        429,
      );
    }

    if (!res.ok) {
      let detail = res.statusText;
      try {
        const body = (await res.json()) as { msg?: string; error?: { message?: string } };
        detail = body.msg || body.error?.message || detail;
      } catch {
        /* non-JSON error page */
      }
      throw new NasaApiError(`${label} returned ${res.status}${detail ? `: ${detail}` : ''}`, 'http', res.status);
    }

    return (await res.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

/** GET an api.nasa.gov endpoint, retrying transient failures (5xx, network, timeout) with backoff. */
async function nasaFetch<T>(path: string, params: Record<string, string>, label: string): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fetchOnce<T>(path, params, label);
    } catch (err) {
      const transient =
        err instanceof NasaApiError &&
        (err.kind === 'network' || err.kind === 'timeout' || (err.status ?? 0) >= 500);
      if (!transient || attempt >= MAX_RETRIES) throw err;
      await wait(800 * 2 ** attempt);
    }
  }
}

/** Local calendar date as YYYY-MM-DD. */
export function toIsoDate(d: Date = new Date()): string {
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/* ── APOD ── */
export function fetchApod(date?: string): Promise<ApodData> {
  return nasaFetch<ApodData>('/planetary/apod', date ? { date } : {}, 'Picture of the Day');
}

/* ── NeoWs (Near-Earth Objects) ── */
export async function fetchNeoFeed(date: string = toIsoDate()): Promise<NeoFeedResponse> {
  const { element_count, near_earth_objects } = await nasaFetch<NeoFeedResponse>(
    '/neo/rest/v1/feed',
    { start_date: date, end_date: date },
    'Near-Earth Objects',
  );
  // Drop `links`: its URLs contain the api_key.
  return { element_count, near_earth_objects };
}

/* ── EPIC (Earth Polychromatic Imaging Camera) ── */
export function fetchEpicImages(): Promise<EpicImage[]> {
  return nasaFetch<EpicImage[]>('/EPIC/api/natural', {}, 'EPIC');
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
