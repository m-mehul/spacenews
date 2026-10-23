import { Suspense, lazy, useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import LoadingScreen from './components/LoadingScreen';
import ApodSection from './components/ApodSection';
import AsteroidsSection from './components/AsteroidsSection';
import EpicSection from './components/EpicSection';
import AnimatedSection from './components/AnimatedSection';
import Footer from './components/Footer';

const HeroScene = lazy(() => import('./scenes/HeroScene'));

function App() {
  const [sceneReady, setSceneReady] = useState(false);

  useEffect(() => {
    // Give the 3D scene a moment to hydrate, then fade in
    const t = setTimeout(() => setSceneReady(true), 1800);
    return () => clearTimeout(t);
  }, []);

  return (
    <>
      {/* Loading overlay */}
      <div
        className={`transition-opacity duration-700 ${sceneReady ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
        style={{ position: 'fixed', inset: 0, zIndex: 100 }}
      >
        <LoadingScreen />
      </div>

      <Navbar />

      {/* ── Hero Section ── */}
      <section id="hero" className="relative h-screen w-full overflow-hidden">
        <Suspense fallback={null}>
          <HeroScene />
        </Suspense>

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

export default App;
