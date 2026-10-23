import { create } from 'zustand';
import {
  fetchApod,
  fetchNeoFeed,
  fetchEpicImages,
} from '../services/nasa';
import type { ApodData, NeoAsteroid, EpicImage } from '../services/types';

interface SpaceState {
  /* ── APOD ── */
  apod: ApodData | null;
  apodLoading: boolean;
  apodError: string | null;
  loadApod: () => Promise<void>;

  /* ── NEO ── */
  asteroids: NeoAsteroid[];
  asteroidsCount: number;
  asteroidsLoading: boolean;
  asteroidsError: string | null;
  loadAsteroids: () => Promise<void>;

  /* ── EPIC ── */
  epicImages: EpicImage[];
  epicLoading: boolean;
  epicError: string | null;
  loadEpic: () => Promise<void>;

  /* ── Global ── */
  loadAll: () => Promise<void>;
}

/** Cache expiry: 10 minutes (DEMO_KEY allows 30 req/hr) */
const CACHE_MS = 10 * 60 * 1000;
const cacheTimestamps: Record<string, number> = {};

function isCached(key: string): boolean {
  const ts = cacheTimestamps[key];
  return !!ts && Date.now() - ts < CACHE_MS;
}

export const useSpaceStore = create<SpaceState>((set, get) => ({
  // ── APOD ──
  apod: null,
  apodLoading: false,
  apodError: null,
  loadApod: async () => {
    if (get().apod && isCached('apod')) return;
    set({ apodLoading: true, apodError: null });
    try {
      const data = await fetchApod();
      cacheTimestamps.apod = Date.now();
      set({ apod: data, apodLoading: false });
    } catch (e) {
      set({ apodError: (e as Error).message, apodLoading: false });
    }
  },

  // ── Asteroids ──
  asteroids: [],
  asteroidsCount: 0,
  asteroidsLoading: false,
  asteroidsError: null,
  loadAsteroids: async () => {
    if (get().asteroids.length > 0 && isCached('neo')) return;
    set({ asteroidsLoading: true, asteroidsError: null });
    try {
      const feed = await fetchNeoFeed();
      const allAsteroids = Object.values(feed.near_earth_objects).flat();
      cacheTimestamps.neo = Date.now();
      set({
        asteroids: allAsteroids,
        asteroidsCount: feed.element_count,
        asteroidsLoading: false,
      });
    } catch (e) {
      set({ asteroidsError: (e as Error).message, asteroidsLoading: false });
    }
  },

  // ── EPIC ──
  epicImages: [],
  epicLoading: false,
  epicError: null,
  loadEpic: async () => {
    if (get().epicImages.length > 0 && isCached('epic')) return;
    set({ epicLoading: true, epicError: null });
    try {
      const imgs = await fetchEpicImages();
      cacheTimestamps.epic = Date.now();
      set({ epicImages: imgs, epicLoading: false });
    } catch (e) {
      set({ epicError: (e as Error).message, epicLoading: false });
    }
  },

  // ── Load all ──
  loadAll: async () => {
    const { loadApod, loadAsteroids, loadEpic } = get();
    await Promise.allSettled([loadApod(), loadAsteroids(), loadEpic()]);
  },
}));
