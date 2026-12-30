/** Skeleton loading cards for each section type. */
export function ApodSkeleton() {
  return (
    <div className="glass p-6 max-w-4xl mx-auto">
      <div className="skeleton h-6 w-48 mb-4" />
      <div className="skeleton w-full aspect-video mb-4 rounded-xl" />
      <div className="skeleton h-4 w-full mb-2" />
      <div className="skeleton h-4 w-3/4" />
    </div>
  );
}

export function AsteroidSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="glass p-5">
          <div className="skeleton h-5 w-32 mb-3" />
          <div className="skeleton h-4 w-full mb-2" />
          <div className="skeleton h-4 w-2/3 mb-2" />
          <div className="skeleton h-4 w-1/2" />
        </div>
      ))}
    </div>
  );
}

export function EpicSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="glass p-4">
          <div className="skeleton w-full aspect-square mb-3 rounded-xl" />
          <div className="skeleton h-4 w-2/3" />
        </div>
      ))}
    </div>
  );
}

export function NewsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="glass overflow-hidden">
          <div className="skeleton w-full aspect-[16/9] rounded-none" />
          <div className="p-5">
            <div className="skeleton h-3 w-24 mb-3" />
            <div className="skeleton h-4 w-full mb-2" />
            <div className="skeleton h-4 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}
