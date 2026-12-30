import { useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useSpaceStore } from '../store/useSpaceStore';
import SectionHeader from './SectionHeader';
import ErrorFallback, { StaleNotice } from './ErrorFallback';
import { ApodSkeleton } from './Skeletons';
import type { ApodData } from '../services/types';

/** Anything narrower than this is a placeholder (the API sometimes returns a site logo), not a real APOD. */
const MIN_REAL_IMAGE_WIDTH = 400;

function ApodMedia({ apod }: { apod: ApodData }) {
  const [failed, setFailed] = useState(false);

  if (apod.media_type === 'video') {
    return (
      <div className="aspect-video">
        <iframe
          src={apod.url}
          title={apod.title}
          allowFullScreen
          loading="lazy"
          className="w-full h-full border-0"
        />
      </div>
    );
  }

  if (apod.media_type === 'image' && !failed) {
    return (
      <a href={apod.hdurl || apod.url} target="_blank" rel="noopener noreferrer" className="block overflow-hidden">
        <img
          src={apod.url}
          alt={apod.title}
          loading="lazy"
          onError={() => setFailed(true)}
          onLoad={(e) => e.currentTarget.naturalWidth < MIN_REAL_IMAGE_WIDTH && setFailed(true)}
          className="w-full object-cover max-h-[500px] hover:scale-[1.02] transition-transform duration-500"
        />
      </a>
    );
  }

  // Interactive pages ("other") or an image that failed to load.
  return (
    <div className="aspect-video flex flex-col items-center justify-center gap-3 bg-deep text-center px-6">
      <span className="text-4xl">🔭</span>
      <p className="text-sm text-text-dim">
        {failed ? "NASA's API didn't return a usable image for this entry." : "Today's entry isn't a still image."}
      </p>
      <a
        href={apod.link ?? `https://apod.nasa.gov/apod/ap${apod.date.slice(2).replaceAll('-', '')}.html`}
        target="_blank"
        rel="noopener noreferrer"
        className="text-sm text-accent-bright hover:text-white transition-colors"
      >
        Open it on apod.nasa.gov →
      </a>
    </div>
  );
}

/** Astronomy Picture of the Day section. */
export default function ApodSection() {
  const { apod, apodError, loadDaily } = useSpaceStore(
    useShallow((s) => ({ apod: s.apod, apodError: s.errors.apod, loadDaily: s.loadDaily })),
  );

  useEffect(() => {
    loadDaily();
  }, [loadDaily]);

  const retry = () => loadDaily(true);

  return (
    <div className="max-w-4xl mx-auto">
      <SectionHeader tag="APOD" title="Picture of the Day" subtitle={apod?.date} />

      {!apod && apodError && <ErrorFallback message={apodError} onRetry={retry} />}
      {!apod && !apodError && <ApodSkeleton />}

      {apod && (
        <>
          {apodError && <StaleNotice message={apodError} onRetry={retry} />}
          <div className="glass glass-hover overflow-hidden transition-all duration-300">
            <ApodMedia key={apod.url} apod={apod} />

            <div className="p-6 sm:p-8">
              <h3 className="text-xl sm:text-2xl font-bold mb-3 text-white">{apod.title}</h3>
              <p className="text-text-dim text-sm sm:text-base leading-relaxed">{apod.explanation}</p>
              {apod.copyright && (
                <p className="mt-4 text-xs text-text-dim/60 mono">© {apod.copyright.trim()}</p>
              )}
              {apod.link && (
                <a
                  href={apod.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block mt-4 text-xs text-accent hover:text-accent-bright transition-colors"
                >
                  Read it on science.nasa.gov →
                </a>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
