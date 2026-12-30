/* ── NASA API response types ── */

export interface ApodData {
  date: string;
  title: string;
  explanation: string;
  url: string;
  hdurl?: string;
  /** APOD occasionally publishes interactive pages, reported as "other". */
  media_type: 'image' | 'video' | 'other';
  thumbnail_url?: string;
  copyright?: string;
  /** Where the daily job got it: the APOD API, or the APOD post in the nasa.gov feed. */
  source?: 'apod-api' | 'nasa-feed';
  /** Article page when the entry came from the nasa.gov feed. */
  link?: string;
}

export interface NeoAsteroid {
  id: string;
  name: string;
  nasa_jpl_url: string;
  absolute_magnitude_h: number;
  estimated_diameter: {
    meters: {
      estimated_diameter_min: number;
      estimated_diameter_max: number;
    };
  };
  is_potentially_hazardous_asteroid: boolean;
  close_approach_data: {
    close_approach_date: string;
    close_approach_date_full?: string;
    relative_velocity: {
      kilometers_per_second: string;
      kilometers_per_hour: string;
    };
    miss_distance: {
      kilometers: string;
      lunar: string;
    };
    orbiting_body: string;
  }[];
}

export interface EpicImage {
  identifier: string;
  caption: string;
  image: string;
  version: string;
  /** "YYYY-MM-DD HH:mm:ss" in UTC */
  date: string;
  centroid_coordinates: {
    lat: number;
    lon: number;
  };
}

export interface NewsItem {
  title: string;
  link: string;
  /** ISO timestamp */
  date: string;
  categories: string[];
  summary: string;
  image: string | null;
}

export type DailySection = 'apod' | 'neo' | 'epic' | 'news';

/**
 * public/data/daily.json, written by scripts/fetch-daily.mjs on a schedule.
 * A section is null only if it has never been fetched successfully.
 */
export interface DailyData {
  generatedAt: string;
  /** When each section was last refreshed from NASA (older than generatedAt = kept from a previous run). */
  updatedAt: Partial<Record<DailySection, string | null>>;
  apod: ApodData | null;
  neo: { date: string; element_count: number; asteroids: NeoAsteroid[] } | null;
  epic: EpicImage[] | null;
  news: NewsItem[] | null;
}
