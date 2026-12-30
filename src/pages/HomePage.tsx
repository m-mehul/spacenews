import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import LoadingScreen from '../components/LoadingScreen';
import ApodSection from '../components/ApodSection';
import AsteroidsSection from '../components/AsteroidsSection';
import EpicSection from '../components/EpicSection';
import NewsSection from '../components/NewsSection';
import AnimatedSection from '../components/AnimatedSection';
import SceneErrorBoundary from '../components/SceneErrorBoundary';
import Footer from '../components/Footer';

const HeroScene = lazy(() => import('../scenes/HeroScene'));

/** Never keep the loader up longer than this, even if the texture is slow. */
const LOADER_TIMEOUT_MS = 8000;

export default function HomePage() {
  const [sceneReady, setSceneReady] = useState(false);
  const markReady = useCallback(() => setSceneReady(true), []);

  useEffect(() => {
    const t = setTimeout(markReady, LOADER_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [markReady]);

  return (
    <>
      {/* Loading overlay — fades out once the Earth texture is on screen */}
      <div
        className={`transition-opacity duration-700 ${sceneReady ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
        style={{ position: 'fixed', inset: 0, zIndex: 100 }}
        aria-hidden={sceneReady}
      >
        <LoadingScreen />
      </div>

      <Navbar />

      {/* ── Hero Section ── */}
      <section id="hero" className="relative h-svh min-h-[560px] w-full overflow-hidden">
        <SceneErrorBoundary onError={markReady}>
          <Suspense fallback={null}>
            <HeroScene onReady={markReady} />
          </Suspense>
        </SceneErrorBoundary>

        {/* Hero overlay text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-10 px-4">
          <div className={`text-center transition-all duration-1000 delay-500 ${sceneReady ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
            <h1 className="text-4xl sm:text-5xl md:text-7xl font-black tracking-tight mb-4">
              <span className="bg-gradient-to-r from-white via-accent-bright to-cyan bg-clip-text text-transparent">
                Space Hopper
              </span>
            </h1>
            <p className="text-text-dim text-sm sm:text-base md:text-lg max-w-xl mx-auto mb-8">
              Live imagery and data from NASA — asteroids, Earth views, and the cosmos, all in one cinematic dashboard.
            </p>
            <a
              href="#apod"
              className="pointer-events-auto inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-accent/90 hover:bg-accent text-white font-medium text-sm transition-all duration-300 hover:shadow-lg hover:shadow-accent/25 glow-accent"
            >
              Explore ↓
            </a>
            <p className="mt-6 mono text-[11px] tracking-widest uppercase text-text-dim/60">Drag to rotate</p>
          </div>
        </div>

        {/* Bottom gradient fade */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-void to-transparent pointer-events-none z-10" />
      </section>

      {/* ── Content Sections ── */}
      <main>
        <AnimatedSection id="apod">
          <ApodSection />
        </AnimatedSection>

        <AnimatedSection id="news">
          <NewsSection />
        </AnimatedSection>

        <AnimatedSection id="asteroids">
          <AsteroidsSection />
        </AnimatedSection>

        <AnimatedSection id="epic">
          <EpicSection />
        </AnimatedSection>
      </main>

      <Footer />
    </>
  );
}
