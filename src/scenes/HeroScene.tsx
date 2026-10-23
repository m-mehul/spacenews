import { Suspense, useCallback, lazy } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Preload } from '@react-three/drei';
import Starfield from './Starfield';
import DataNode from './DataNode';

const Earth = lazy(() => import('./Earth'));

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
}

/** Full-screen 3D hero scene with Earth, starfield, and data nodes. */
export default function HeroScene() {
  const handleNodeClick = useCallback((id: string) => () => scrollTo(id), []);

  return (
    <Canvas
      camera={{ position: [0, 0, 6], fov: 50 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true }}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
      }}
    >
      <ambientLight intensity={0.25} />
      <directionalLight position={[5, 3, 5]} intensity={1.8} color="#ffe0c0" />
      <pointLight position={[-5, -3, -5]} intensity={0.4} color="#6c63ff" />

      <Starfield count={1800} />

      <Suspense fallback={null}>
        <Earth />
        <Preload all />
      </Suspense>

      {/* Data nodes */}
      <DataNode
        position={[3.2, 1.2, 0]}
        label="📷 Picture of the Day"
        color="#6c63ff"
        onClick={handleNodeClick('apod')}
      />
      <DataNode
        position={[-3.0, -0.5, 0.5]}
        label="☄️ Near-Earth Asteroids"
        color="#00d4ff"
        onClick={handleNodeClick('asteroids')}
      />
      <DataNode
        position={[2.8, -1.5, -0.5]}
        label="🌍 Earth from Space"
        color="#00e676"
        onClick={handleNodeClick('epic')}
      />

      <OrbitControls
        enablePan={false}
        enableZoom={false}
        autoRotate
        autoRotateSpeed={0.3}
        minPolarAngle={Math.PI / 3}
        maxPolarAngle={(Math.PI * 2) / 3}
      />
    </Canvas>
  );
}
