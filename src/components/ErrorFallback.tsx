interface ErrorFallbackProps {
  message: string;
  onRetry?: () => void;
}

/** Friendly error card shown when an API call fails. */
export default function ErrorFallback({ message, onRetry }: ErrorFallbackProps) {
  return (
    <div role="alert" className="glass flex flex-col items-center justify-center gap-4 p-8 text-center max-w-md mx-auto">
      <div className="text-4xl">🛸</div>
      <h3 className="text-lg font-semibold text-text">Houston, we have a problem</h3>
      <p className="text-sm text-text-dim leading-relaxed">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-2 px-5 py-2 rounded-xl bg-accent hover:bg-accent-bright text-white text-sm font-medium transition-colors duration-200 cursor-pointer"
        >
          Try Again
        </button>
      )}
    </div>
  );
}

/** Small banner shown when a refresh failed but cached data is still on screen. */
export function StaleNotice({ message, onRetry }: ErrorFallbackProps) {
  return (
    <div role="status" className="mb-6 flex flex-wrap items-center justify-center gap-3 text-xs text-text-dim">
      <span className="mono px-2 py-0.5 rounded-full border border-danger/30 bg-danger/10 text-danger">OFFLINE</span>
      <span>Showing cached data. {message}</span>
      {onRetry && (
        <button onClick={onRetry} className="text-accent-bright hover:text-white underline-offset-2 hover:underline cursor-pointer">
          Retry
        </button>
      )}
    </div>
  );
}
