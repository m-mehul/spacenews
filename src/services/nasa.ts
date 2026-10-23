import type { ApodData, EpicImage, NeoFeedResponse } from './types';

const API_KEY = import.meta.env.VITE_NASA_API_KEY || 'DEMO_KEY';
const BASE = 'https://api.nasa.gov';

/**
 * Generic fetch wrapper with timeout, error handling, and rate-limit awareness.
 */
async function nasaFetch<T>(url: string, label: string): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);

  try {
    const res = await fetch(url, { signal: controller.signal });

    if (res.status === 429) {
      throw new Error(`Rate limit exceeded for ${label}. DEMO_KEY allows 30 req/hr. Try again later.`);
    }

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`${label} failed (${res.status}): ${body || res.statusText}`);
    }

    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(`${label} request timed out after 15 s.`);
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

/* ── APOD ── */
export async function fetchApod(): Promise<ApodData> {
  return nasaFetch<ApodData>(
    `${BASE}/planetary/apod?api_key=${API_KEY}`,
    'APOD',
  );
}

/* ── NeoWs (Near-Earth Objects) ── */
export async function fetchNeoFeed(): Promise<NeoFeedResponse> {
  const today = new Date().toISOString().slice(0, 10);
  return nasaFetch<NeoFeedResponse>(
    `${BASE}/neo/rest/v1/feed?start_date=${today}&end_date=${today}&api_key=${API_KEY}`,
    'NeoWs',
  );
}

/* ── EPIC (Earth Polychromatic Imaging Camera) ── */
export async function fetchEpicImages(): Promise<EpicImage[]> {
  return nasaFetch<EpicImage[]>(
    `${BASE}/EPIC/api/natural?api_key=${API_KEY}`,
    'EPIC',
  );
}

/**
 * Build the full EPIC image URL from an EpicImage object.
 * Format: https://epic.gsfc.nasa.gov/archive/natural/{yyyy}/{mm}/{dd}/png/{image}.png
 */
export function getEpicImageUrl(img: EpicImage): string {
  const d = img.date.slice(0, 10).split('-');
  return `https://epic.gsfc.nasa.gov/archive/natural/${d[0]}/${d[1]}/${d[2]}/png/${img.image}.png`;
}
