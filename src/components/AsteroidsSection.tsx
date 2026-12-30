import { useEffect } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useSpaceStore } from '../store/useSpaceStore';
import SectionHeader from './SectionHeader';
import ErrorFallback, { StaleNotice } from './ErrorFallback';
import { AsteroidSkeleton } from './Skeletons';
import { toIsoDate } from '../services/nasa';
import type { NeoAsteroid } from '../services/types';

function AsteroidCard({ asteroid }: { asteroid: NeoAsteroid }) {
  const approach = asteroid.close_approach_data[0];
  const diamMin = asteroid.estimated_diameter.meters.estimated_diameter_min.toFixed(0);
  const diamMax = asteroid.estimated_diameter.meters.estimated_diameter_max.toFixed(0);
  const isHazardous = asteroid.is_potentially_hazardous_asteroid;

  return (
    <div className="glass glass-hover p-5 transition-all duration-300 group">
      <div className="flex items-start justify-between gap-2 mb-3">
        <h4 className="text-sm font-semibold text-white truncate flex-1">
          {asteroid.name.replace(/[()]/g, '')}
        </h4>
        {isHazardous && (
          <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-danger/15 text-danger border border-danger/25">
            Hazardous
          </span>
        )}
      </div>

      <div className="space-y-2 text-xs">
        <div className="flex justify-between">
          <span className="text-text-dim">Diameter</span>
          <span className="mono text-cyan">{diamMin}–{diamMax} m</span>
        </div>
        {approach && (
          <>
            <div className="flex justify-between">
              <span className="text-text-dim">Velocity</span>
              <span className="mono text-accent-bright">
                {Number(approach.relative_velocity.kilometers_per_hour).toLocaleString(undefined, { maximumFractionDigits: 0 })} km/h
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-dim">Miss distance</span>
              <span className="mono text-success">
                {Number(approach.miss_distance.lunar).toFixed(1)} LD
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-dim">Approach</span>
              <span className="mono text-text-dim">
                {approach.close_approach_date}
              </span>
            </div>
          </>
        )}
      </div>

      <a
        href={asteroid.nasa_jpl_url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block mt-4 text-xs text-accent hover:text-accent-bright transition-colors"
      >
        View on JPL →
      </a>
    </div>
  );
}

export default function AsteroidsSection() {
  const { asteroids, asteroidsCount, asteroidsDate, asteroidsLoading, asteroidsError, loadDaily } = useSpaceStore(
    useShallow((s) => ({
      asteroids: s.asteroids,
      asteroidsCount: s.asteroidsCount,
      asteroidsDate: s.asteroidsDate,
      asteroidsLoading: s.loading,
      asteroidsError: s.errors.neo,
      loadDaily: s.loadDaily,
    })),
  );

  useEffect(() => {
    loadDaily();
  }, [loadDaily]);

  const retry = () => loadDaily(true);
  const onDay = asteroidsDate === toIsoDate() ? 'today' : `on ${asteroidsDate}`;
  const hasData = asteroids.length > 0;
  const hazardous = asteroids.filter((a) => a.is_potentially_hazardous_asteroid).length;

  const sorted = [...asteroids].sort(
    (a, b) =>
      Number(a.close_approach_data[0]?.miss_distance?.lunar ?? Infinity) -
      Number(b.close_approach_data[0]?.miss_distance?.lunar ?? Infinity),
  );

  return (
    <div className="max-w-6xl mx-auto">
      <SectionHeader
        tag="NeoWs"
        title="Near-Earth Asteroids"
        subtitle={
          hasData
            ? `${asteroidsCount} objects pass Earth ${onDay}, ${hazardous} flagged potentially hazardous. Sorted by closest approach.`
            : 'Objects making a close approach to Earth today'
        }
      />

      {!hasData && asteroidsError && <ErrorFallback message={asteroidsError} onRetry={retry} />}
      {!hasData && !asteroidsError && (asteroidsLoading || !asteroidsDate) && <AsteroidSkeleton />}
      {!hasData && !asteroidsError && !asteroidsLoading && asteroidsDate && (
        <p className="glass p-8 text-center text-sm text-text-dim max-w-md mx-auto">
          No close approaches recorded for <span className="mono">{asteroidsDate}</span>.
        </p>
      )}

      {hasData && (
        <>
          {asteroidsError && <StaleNotice message={asteroidsError} onRetry={retry} />}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sorted.slice(0, 9).map((a) => (
              <AsteroidCard key={a.id} asteroid={a} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
