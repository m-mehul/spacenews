import { useEffect } from 'react';
import { useSpaceStore } from '../store/useSpaceStore';
import SectionHeader from './SectionHeader';
import ErrorFallback from './ErrorFallback';
import { ApodSkeleton } from './Skeletons';

/** Astronomy Picture of the Day section. */
export default function ApodSection() {
  const { apod, apodLoading, apodError, loadApod } = useSpaceStore();

  useEffect(() => {
    loadApod();
  }, [loadApod]);

  if (apodLoading) return <ApodSkeleton />;
  if (apodError) return <ErrorFallback message={apodError} onRetry={loadApod} />;
  if (!apod) return null;

  return (
    <div className="max-w-4xl mx-auto">
      <SectionHeader
        tag="APOD"
        title="Picture of the Day"
        subtitle={apod.date}
      />

      <div className="glass glass-hover overflow-hidden transition-all duration-300">
        {apod.media_type === 'image' ? (
          <a href={apod.hdurl || apod.url} target="_blank" rel="noopener noreferrer">
            <img
              src={apod.url}
              alt={apod.title}
              loading="lazy"
              className="w-full object-cover max-h-[500px] hover:scale-[1.02] transition-transform duration-500"
            />
          </a>
        ) : (
          <div className="aspect-video">
            <iframe
              src={apod.url}
              title={apod.title}
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>
        )}

        <div className="p-6 sm:p-8">
          <h3 className="text-xl sm:text-2xl font-bold mb-3 text-white">{apod.title}</h3>
          <p className="text-text-dim text-sm sm:text-base leading-relaxed">{apod.explanation}</p>
          {apod.copyright && (
            <p className="mt-4 text-xs text-text-dim/60 mono">
              © {apod.copyright}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
