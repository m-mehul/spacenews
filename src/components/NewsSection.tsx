import { useEffect, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useSpaceStore } from '../store/useSpaceStore';
import SectionHeader from './SectionHeader';
import ErrorFallback, { StaleNotice } from './ErrorFallback';
import { NewsSkeleton } from './Skeletons';
import type { NewsItem } from '../services/types';

function timeAgo(iso: string): string {
  const hours = Math.round((Date.now() - Date.parse(iso)) / 3_600_000);
  if (hours < 1) return 'just now';
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

function NewsCard({ item, featured }: { item: NewsItem; featured: boolean }) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = item.image && !imageFailed;

  return (
    <a
      href={item.link}
      target="_blank"
      rel="noopener noreferrer"
      className={`glass glass-hover group flex flex-col overflow-hidden transition-all duration-300 ${
        featured ? 'sm:col-span-2 lg:row-span-2' : ''
      }`}
    >
      <div className={`relative overflow-hidden bg-deep ${featured ? 'aspect-[16/9] lg:flex-1' : 'aspect-[16/9]'}`}>
        {showImage ? (
          <img
            src={item.image!}
            alt=""
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-4xl bg-gradient-to-br from-nebula to-deep">
            🛰️
          </div>
        )}
        {item.categories[0] && (
          <span className="absolute top-3 left-3 max-w-[80%] truncate px-2 py-0.5 rounded-full text-[10px] mono uppercase tracking-wider bg-void/75 text-accent-bright border border-accent/30 backdrop-blur-sm">
            {item.categories[0]}
          </span>
        )}
      </div>

      <div className="p-5 flex flex-col gap-2">
        <p className="mono text-[11px] text-text-dim">
          <time dateTime={item.date}>
            {new Date(item.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          </time>{' '}
          · {timeAgo(item.date)}
        </p>
        <h3 className={`font-semibold text-white leading-snug group-hover:text-accent-bright transition-colors ${
          featured ? 'text-lg sm:text-xl' : 'text-sm sm:text-base'
        }`}>
          {item.title}
        </h3>
        {item.summary && (
          <p className={`text-text-dim text-sm leading-relaxed ${featured ? 'line-clamp-4' : 'line-clamp-3'}`}>
            {item.summary}
          </p>
        )}
        <span className="mt-1 text-xs text-accent group-hover:text-accent-bright transition-colors">Read on nasa.gov →</span>
      </div>
    </a>
  );
}

/** Latest stories from the nasa.gov news feed (APOD posts are shown in their own section). */
export default function NewsSection() {
  const { news, newsError, loadDaily } = useSpaceStore(
    useShallow((s) => ({ news: s.news, newsError: s.errors.news, loadDaily: s.loadDaily })),
  );

  useEffect(() => {
    loadDaily();
  }, [loadDaily]);

  const retry = () => loadDaily(true);
  const hasData = news.length > 0;

  return (
    <div className="max-w-6xl mx-auto">
      <SectionHeader tag="NASA" title="Latest from NASA" subtitle="Today's stories from nasa.gov, refreshed every few hours" />

      {!hasData && newsError && <ErrorFallback message={newsError} onRetry={retry} />}
      {!hasData && !newsError && <NewsSkeleton />}

      {hasData && (
        <>
          {newsError && <StaleNotice message={newsError} onRetry={retry} />}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {news.slice(0, 7).map((item, i) => (
              <NewsCard key={item.link} item={item} featured={i === 0} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
