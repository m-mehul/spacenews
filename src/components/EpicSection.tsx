import { useEffect, useState } from 'react';
import { useSpaceStore } from '../store/useSpaceStore';
import { getEpicImageUrl } from '../services/nasa';
import SectionHeader from './SectionHeader';
import ErrorFallback from './ErrorFallback';
import { EpicSkeleton } from './Skeletons';
import type { EpicImage } from '../services/types';

function EpicCard({ img }: { img: EpicImage }) {
  const [loaded, setLoaded] = useState(false);
  const url = getEpicImageUrl(img);

  return (
    <div className="glass glass-hover overflow-hidden transition-all duration-300 group">
      <div className="relative aspect-square bg-deep">
        {!loaded && <div className="skeleton absolute inset-0" />}
        <img
          src={url}
          alt={img.caption}
          loading="lazy"
          onLoad={() => setLoaded(true)}
          className={`w-full h-full object-cover transition-all duration-700 group-hover:scale-105 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        />
      </div>
      <div className="p-4">
        <p className="text-xs mono text-accent-bright mb-1">
          {new Date(img.date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </p>
        <p className="text-[11px] text-text-dim">
          Lat {img.coords.centroid_coordinates.lat.toFixed(2)}° · Lon{' '}
          {img.coords.centroid_coordinates.lon.toFixed(2)}°
        </p>
      </div>
    </div>
  );
}

export default function EpicSection() {
  const { epicImages, epicLoading, epicError, loadEpic } = useSpaceStore();

  useEffect(() => {
    loadEpic();
  }, [loadEpic]);

  if (epicLoading) return <EpicSkeleton />;
  if (epicError) return <ErrorFallback message={epicError} onRetry={loadEpic} />;
  if (epicImages.length === 0) return null;

  return (
    <div className="max-w-6xl mx-auto">
      <SectionHeader
        tag="EPIC"
        title="Earth from Space"
        subtitle="Latest images from DSCOVR's Earth Polychromatic Imaging Camera"
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {epicImages.slice(0, 6).map((img) => (
          <EpicCard key={img.identifier} img={img} />
        ))}
      </div>
    </div>
  );
}
