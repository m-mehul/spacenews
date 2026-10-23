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
    kilometers: {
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

/**
 * NeoWs feed. The raw response also carries a `links` object whose URLs
 * embed the api_key, so it is deliberately left out of this type and never
 * stored or logged.
 */
export interface NeoFeedResponse {
  element_count: number;
  near_earth_objects: Record<string, NeoAsteroid[]>;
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

export type NasaErrorKind = 'rate-limit' | 'timeout' | 'network' | 'http';

export interface RateLimitInfo {
  limit: number | null;
  remaining: number | null;
}
