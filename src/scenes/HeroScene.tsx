import { Suspense, useCallback, useEffect, useRef, useState, lazy, type ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, Preload } from '@react-three/drei';
import Starfield from './Starfield';
import DataNode from './DataNode';
import DragRotate from './DragRotate';
import { useSceneQuality } from '../hooks/useSceneQuality';

const Earth = lazy(() => import('./Earth'));

type Vec3 = [number, number, number];

interface NodeSpec {
  id: string;
  label: string;
  color: string;
  wide: Vec3;
  tall: Vec3;
}

const NODES: NodeSpec[] = [
  { id: 'apod', label: '📷 Picture of the Day', color: '#6c63ff', wide: [2.7, 1.7, 0.6], tall: [0.3, 3.3, 0] },
  { id: 'asteroids', label: '☄️ Near-Earth Asteroids', color: '#00d4ff', wide: [-2.5, -0.7, 0.6], tall: [-1.1, -3.0, 0.5] },
  { id: 'epic', label: '🌍 Earth from Space', color: '#00e676', wide: [2.5, -1.8, 0.4], tall: [1.1, -3.7, -0.5] },
  { id: 'news', label: '📰 NASA News', color: '#ffb347', wide: [-2.4, 1.5, -0.4], tall: [-0.9, 4.1, -0.3] },
];

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
}

/** Scales the globe + nodes down on portrait screens so the Earth always fits. */
function FitToViewport({ children }: { children: (tall: boolean) => ReactNode }) {
  const { width, height } = useThree((s) => s.size);
  const aspect = width / Math.max(height, 1);
  const tall = aspect < 1;
  // At z=6 / fov 50 the visible half-height is ~2.8 and half-width ~2.8 * aspect.
  // Wide: shrink only when the globe + side nodes would overflow horizontally.
  // Tall: nodes stack above/below the globe (y from -3.9 to 4.3), so also cap the
  // scale so the top node clears the navbar on tablets as well as phones.
  const scale = tall ? Math.min(aspect * 1.05, 0.55) : Math.min(1, aspect * 0.7);
  return <group scale={scale}>{children(tall)}</group>;
}

interface HeroSceneProps {
  onReady?: () => void;
}

/** Full-screen 3D hero scene with Earth, starfield, and data nodes. */
export default function HeroScene({ onReady }: HeroSceneProps) {
  const quality = useSceneQuality();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const handleNodeClick = useCallback((id: string) => () => scrollTo(id), []);

  // Stop rendering while the hero is scrolled out of view.
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const animate = !quality.reducedMotion;

  return (
    <div ref={wrapperRef} className="absolute inset-0">
      <Canvas
        camera={{ position: [0, 0, 6], fov: 50 }}
        dpr={quality.dpr}
        frameloop={visible ? 'always' : 'never'}
        gl={{ antialias: quality.antialias, alpha: true, powerPreference: 'high-performance' }}
        style={{ position: 'absolute', inset: 0, touchAction: quality.touch ? 'pan-y' : 'none' }}
      >
        <ambientLight intensity={0.25} />
        <directionalLight position={[5, 3, 5]} intensity={1.8} color="#ffe0c0" />
        <pointLight position={[-5, -3, -5]} intensity={0.4} color="#6c63ff" />

        <Starfield count={quality.starCount} still={!animate} />

        <FitToViewport>
          {(tall) => {
            const globe = (
              <>
                <Suspense fallback={null}>
                  <Earth segments={quality.sphereSegments} autoRotate={animate} onReady={onReady} />
                  <Preload all />
                </Suspense>

                {NODES.map((n) => (
                  <DataNode
                    key={n.id}
                    position={tall ? n.tall : n.wide}
                    label={n.label}
                    color={n.color}
                    onClick={handleNodeClick(n.id)}
                    animate={animate}
                  />
                ))}
              </>
            );
            return quality.touch ? <DragRotate autoRotate={animate}>{globe}</DragRotate> : globe;
          }}
        </FitToViewport>

        {!quality.touch && (
          <OrbitControls
            enablePan={false}
            enableZoom={false}
            autoRotate={animate}
            autoRotateSpeed={0.3}
            minPolarAngle={Math.PI / 3}
            maxPolarAngle={(Math.PI * 2) / 3}
          />
        )}
      </Canvas>
    </div>
  );
}
