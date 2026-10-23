/** Full-screen loading screen shown while the 3D scene initialises. */
export default function LoadingScreen() {
  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-void">
      <div className="relative mb-8">
        {/* Orbiting ring */}
        <div className="w-20 h-20 rounded-full border-2 border-accent/30 border-t-accent animate-spin" />
        <div className="absolute inset-0 flex items-center justify-center text-2xl">🌍</div>
      </div>
      <p className="mono text-sm text-accent-bright animate-pulse">
        Initialising Space Hopper…
      </p>
    </div>
  );
}
