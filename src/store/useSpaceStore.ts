import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  fetchApod,
  fetchNeoFeed,
  fetchEpicImages,
  getRateLimit,
  toIsoDate,
  NasaApiError,
} from '../services/nasa';
import type { ApodData, NeoAsteroid, EpicImage, RateLimitInfo } from '../services/types';

type CacheKey = 'apod' | 'neo' | 'epic';

interface SpaceState {
  /* ── APOD ── */
  apod: ApodData | null;
  apodLoading: boolean;
  apodError: string | null;
  loadApod: (force?: boolean) => Promise<void>;

  /* ── NEO ── */
  asteroids: NeoAsteroid[];
  asteroidsCount: number;
  asteroidsDate: string | null;
  asteroidsLoading: boolean;
  asteroidsError: string | null;
  loadAsteroids: (force?: boolean) => Promise<void>;

  /* ── EPIC ── */
  epicImages: EpicImage[];
  epicLoading: boolean;
  epicError: string | null;
  loadEpic: (force?: boolean) => Promise<void>;

  /* ── Cache / quota ── */
  fetchedAt: Partial<Record<CacheKey, number>>;
  rateLimit: RateLimitInfo;

  /* ── Global ── */
  loadAll: () => Promise<void>;
}

/**
 * Cache lifetimes. Responses are persisted to localStorage so reloads don't
 * spend quota (DEMO_KEY: ~30 req/hour, 50/day per IP).
 */
const CACHE_MS: Record<CacheKey, number> = {
  apod: 3 * 60 * 60 * 1000,
  neo: 60 * 60 * 1000,
  epic: 3 * 60 * 60 * 1000,
};

function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : 'Something went wrong talking to NASA.';
}

export const useSpaceStore = create<SpaceState>()(
  persist(
    (set, get) => {
      const isFresh = (key: CacheKey) => {
        const ts = get().fetchedAt[key];
        return !!ts && Date.now() - ts < CACHE_MS[key];
      };

      const markFetched = (key: CacheKey) => ({
        fetchedAt: { ...get().fetchedAt, [key]: Date.now() },
        rateLimit: getRateLimit(),
      });

      return {
        // ── APOD ──
        apod: null,
        apodLoading: false,
        apodError: null,
        loadApod: async (force = false) => {
          const s = get();
          if (s.apodLoading || (!force && s.apod && isFresh('apod'))) return;
          set({ apodLoading: true, apodError: null });
          try {
            let data: ApodData;
            try {
              data = await fetchApod();
            } catch (e) {
              // Today's entry can be missing or the service can hiccup; fall back to yesterday.
              if (e instanceof NasaApiError && e.kind === 'rate-limit') throw e;
              const yesterday = new Date();
              yesterday.setDate(yesterday.getDate() - 1);
              data = await fetchApod(toIsoDate(yesterday));
            }
            set({ apod: data, apodLoading: false, ...markFetched('apod') });
          } catch (e) {
            set({ apodError: errorMessage(e), apodLoading: false, rateLimit: getRateLimit() });
          }
        },

        // ── Asteroids ──
        asteroids: [],
        asteroidsCount: 0,
        asteroidsDate: null,
        asteroidsLoading: false,
        asteroidsError: null,
        loadAsteroids: async (force = false) => {
          const s = get();
          const today = toIsoDate();
          if (s.asteroidsLoading) return;
          if (!force && s.asteroids.length > 0 && s.asteroidsDate === today && isFresh('neo')) return;
          set({ asteroidsLoading: true, asteroidsError: null });
          try {
            const feed = await fetchNeoFeed(today);
            set({
              asteroids: Object.values(feed.near_earth_objects).flat(),
              asteroidsCount: feed.element_count,
              asteroidsDate: today,
              asteroidsLoading: false,
              ...markFetched('neo'),
            });
          } catch (e) {
            set({ asteroidsError: errorMessage(e), asteroidsLoading: false, rateLimit: getRateLimit() });
          }
        },

        // ── EPIC ──
        epicImages: [],
        epicLoading: false,
        epicError: null,
        loadEpic: async (force = false) => {
          const s = get();
          if (s.epicLoading || (!force && s.epicImages.length > 0 && isFresh('epic'))) return;
          set({ epicLoading: true, epicError: null });
          try {
            const imgs = await fetchEpicImages();
            set({ epicImages: imgs, epicLoading: false, ...markFetched('epic') });
          } catch (e) {
            set({ epicError: errorMessage(e), epicLoading: false, rateLimit: getRateLimit() });
          }
        },

        // ── Cache / quota ──
        fetchedAt: {},
        rateLimit: { limit: null, remaining: null },

        // ── Load all ──
        loadAll: async () => {
          const { loadApod, loadAsteroids, loadEpic } = get();
          await Promise.allSettled([loadApod(), loadAsteroids(), loadEpic()]);
        },
      };
    },
    {
      name: 'space-hopper-cache',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // Persist data only — never loading/error flags.
      partialize: (s) => ({
        apod: s.apod,
        asteroids: s.asteroids,
        asteroidsCount: s.asteroidsCount,
        asteroidsDate: s.asteroidsDate,
        epicImages: s.epicImages,
        fetchedAt: s.fetchedAt,
        rateLimit: s.rateLimit,
      }),
    },
  ),
);
