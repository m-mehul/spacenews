import { useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useSpaceStore } from '../store/useSpaceStore';
import { getEpicImageUrl } from '../services/nasa';
import SectionHeader from './SectionHeader';
import ErrorFallback, { StaleNotice } from './ErrorFallback';
import { EpicSkeleton } from './Skeletons';
import type { EpicImage } from '../services/types';

const GALLERY_SIZE = 6;

/** Pick `n` frames spread across the day so the gallery shows different faces of Earth. */
function spreadAcrossDay(images: EpicImage[], n: number): EpicImage[] {
  if (images.length <= n) return images;
  const step = (images.length - 1) / (n - 1);
  return Array.from({ length: n }, (_, i) => images[Math.round(i * step)]);
}

function EpicCard({ img }: { img: EpicImage }) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>('loading');
  const { lat, lon } = img.centroid_coordinates;

  return (
    <div className="glass glass-hover overflow-hidden transition-all duration-300 group">
      <a
        href={getEpicImageUrl(img, 'png')}
        target="_blank"
        rel="noopener noreferrer"
        className="relative block aspect-square bg-deep overflow-hidden"
        aria-label={`Open full-resolution EPIC image from ${img.date} UTC`}
      >
        {status === 'loading' && <div className="skeleton absolute inset-0" />}
        {status === 'failed' ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center text-xs text-text-dim">
            <span className="text-3xl">🌍</span>
            Image unavailable from the EPIC archive
          </div>
        ) : (
          <img
            src={getEpicImageUrl(img, 'jpg')}
            alt={`${img.caption} (${img.date} UTC)`}
            loading="lazy"
            onLoad={() => setStatus('loaded')}
            onError={() => setStatus('failed')}
            className={`w-full h-full object-cover transition-all duration-700 group-hover:scale-105 ${
              status === 'loaded' ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}
      </a>
      <div className="p-4">
        <p className="text-xs mono text-accent-bright mb-1">
          {new Date(`${img.date.replace(' ', 'T')}Z`).toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            timeZoneName: 'short',
          })}
        </p>
        <p className="text-[11px] mono text-text-dim">
          LAT {lat.toFixed(2)}° · LON {lon.toFixed(2)}°
        </p>
      </div>
    </div>
  );
}

export default function EpicSection() {
  const { epicImages, epicError, loadDaily } = useSpaceStore(
    useShallow((s) => ({ epicImages: s.epicImages, epicError: s.errors.epic, loadDaily: s.loadDaily })),
  );

  useEffect(() => {
    loadDaily();
  }, [loadDaily]);

  const retry = () => loadDaily(true);
  const hasData = epicImages.length > 0;

  return (
    <div className="max-w-6xl mx-auto">
      <SectionHeader
        tag="EPIC"
        title="Earth from Space"
        subtitle={
          hasData
            ? `Latest images from DSCOVR's Earth Polychromatic Imaging Camera, 1.5 million km away (${epicImages[0].date.slice(0, 10)})`
            : "Latest images from DSCOVR's Earth Polychromatic Imaging Camera"
        }
      />

      {!hasData && epicError && <ErrorFallback message={epicError} onRetry={retry} />}
      {!hasData && !epicError && <EpicSkeleton />}

      {hasData && (
        <>
          {epicError && <StaleNotice message={epicError} onRetry={retry} />}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {spreadAcrossDay(epicImages, GALLERY_SIZE).map((img) => (
              <EpicCard key={img.identifier} img={img} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
