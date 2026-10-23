import { useState } from 'react';

export interface SceneQuality {
  /** "low" on small screens, few CPU cores, little memory or Save-Data. */
  tier: 'high' | 'low';
  starCount: number;
  dpr: [number, number];
  sphereSegments: number;
  antialias: boolean;
  /** Coarse pointer (phones/tablets): use touch-friendly drag instead of OrbitControls. */
  touch: boolean;
  reducedMotion: boolean;
}

function detect(): SceneQuality {
  const mq = (q: string) => typeof window !== 'undefined' && window.matchMedia(q).matches;
  const nav = typeof navigator !== 'undefined'
    ? (navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } })
    : undefined;

  const low =
    mq('(max-width: 768px)') ||
    (nav?.hardwareConcurrency ?? 8) <= 4 ||
    (nav?.deviceMemory ?? 8) <= 4 ||
    nav?.connection?.saveData === true;

  return {
    tier: low ? 'low' : 'high',
    starCount: low ? 700 : 2200,
    dpr: low ? [1, 1.25] : [1, 2],
    sphereSegments: low ? 40 : 64,
    antialias: !low,
    touch: mq('(pointer: coarse)'),
    reducedMotion: mq('(prefers-reduced-motion: reduce)'),
  };
}

/** Pick 3D quality settings once per mount based on device capability. */
export function useSceneQuality(): SceneQuality {
  const [quality] = useState(detect);
  return quality;
}
