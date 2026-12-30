import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { fetchDaily } from '../services/nasa';
import type { ApodData, DailySection, EpicImage, NeoAsteroid, NewsItem } from '../services/types';

type SectionErrors = Record<DailySection, string | null>;

interface SpaceState {
  /* ── Data (from public/data/daily.json) ── */
  apod: ApodData | null;
  asteroids: NeoAsteroid[];
  asteroidsCount: number;
  asteroidsDate: string | null;
  epicImages: EpicImage[];
  news: NewsItem[];
  /** When the daily job last ran. */
  generatedAt: string | null;

  /* ── Status ── */
  loading: boolean;
  /** Per-section problem: the feed is unreachable, the section is missing, or NASA hasn't refreshed it. */
  errors: SectionErrors;
  fetchedAt: number | null;

  /** Load the daily file; skipped if fetched in the last few minutes unless forced. */
  loadDaily: (force?: boolean) => Promise<void>;
}

/** Re-check the static file at most this often (it changes a few times a day). */
const REFRESH_MS = 10 * 60 * 1000;
/** A section not refreshed from NASA for this long is flagged as stale. */
const STALE_MS = 30 * 60 * 60 * 1000;

const NO_ERRORS: SectionErrors = { apod: null, neo: null, epic: null, news: null };

const MISSING: Record<DailySection, string> = {
  apod: "Today's Picture of the Day isn't available yet.",
  neo: 'Asteroid data is unavailable right now.',
  epic: 'EPIC Earth images are unavailable right now.',
  news: 'NASA news is unavailable right now.',
};

function staleNote(updatedAt: string | null | undefined): string | null {
  if (!updatedAt || Date.now() - Date.parse(updatedAt) < STALE_MS) return null;
  const when = new Date(updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return `NASA hasn't refreshed this since ${when}.`;
}

export const useSpaceStore = create<SpaceState>()(
  persist(
    (set, get) => ({
      apod: null,
      asteroids: [],
      asteroidsCount: 0,
      asteroidsDate: null,
      epicImages: [],
      news: [],
      generatedAt: null,

      loading: false,
      errors: NO_ERRORS,
      fetchedAt: null,

      loadDaily: async (force = false) => {
        const s = get();
        if (s.loading) return;
        if (!force && s.fetchedAt && Date.now() - s.fetchedAt < REFRESH_MS) return;
        set({ loading: true });
        try {
          const d = await fetchDaily();
          const sectionError = (key: DailySection, present: boolean) =>
            present ? staleNote(d.updatedAt[key]) : MISSING[key];
          set({
            apod: d.apod,
            asteroids: d.neo?.asteroids ?? [],
            asteroidsCount: d.neo?.element_count ?? 0,
            asteroidsDate: d.neo?.date ?? null,
            epicImages: d.epic ?? [],
            news: d.news ?? [],
            generatedAt: d.generatedAt,
            errors: {
              apod: sectionError('apod', !!d.apod),
              neo: sectionError('neo', !!d.neo),
              epic: sectionError('epic', !!d.epic?.length),
              news: sectionError('news', !!d.news?.length),
            },
            fetchedAt: Date.now(),
            loading: false,
          });
        } catch (e) {
          const message = e instanceof Error ? e.message : 'Something went wrong loading NASA data.';
          set({ loading: false, errors: { apod: message, neo: message, epic: message, news: message } });
        }
      },
    }),
    {
      name: 'space-hopper-cache',
      // v2: data now comes from the daily file instead of per-endpoint API calls.
      version: 2,
      migrate: () => ({}) as SpaceState,
      storage: createJSONStorage(() => localStorage),
      // Persist data only, so a revisit renders instantly (and offline) before revalidating.
      partialize: (s) => ({
        apod: s.apod,
        asteroids: s.asteroids,
        asteroidsCount: s.asteroidsCount,
        asteroidsDate: s.asteroidsDate,
        epicImages: s.epicImages,
        news: s.news,
        generatedAt: s.generatedAt,
      }),
    },
  ),
);
