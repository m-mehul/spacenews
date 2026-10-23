import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface StarfieldProps {
  count?: number;
  /** Disable drift and parallax for prefers-reduced-motion. */
  still?: boolean;
}

/** Small deterministic PRNG so the star layout is stable across renders. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Procedural starfield with slow drift and mouse parallax. */
export default function Starfield({ count = 2000, still = false }: StarfieldProps) {
  const parallaxRef = useRef<THREE.Group>(null);
  const pointsRef = useRef<THREE.Points>(null);

  const [positions, colors] = useMemo(() => {
    const rand = mulberry32(42);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const tint = new THREE.Color();
    for (let i = 0; i < count; i++) {
      // Shell between r=20 and r=60 so stars never sit in front of the Earth.
      const r = 20 + rand() * 40;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      pos[i * 3 + 2] = r * Math.cos(phi);
      // Mostly white, some blue-ish and warm stars.
      tint.setHSL(rand() < 0.7 ? 0.62 : 0.08, rand() * 0.5, 0.75 + rand() * 0.25);
      col[i * 3] = tint.r;
      col[i * 3 + 1] = tint.g;
      col[i * 3 + 2] = tint.b;
    }
    return [pos, col];
  }, [count]);

  useFrame(({ clock, pointer }, delta) => {
    if (still) return;
    if (pointsRef.current) {
      pointsRef.current.rotation.y = clock.getElapsedTime() * 0.005;
    }
    if (parallaxRef.current) {
      // Ease towards the pointer for a gentle depth effect.
      const k = 1 - Math.exp(-delta * 2);
      parallaxRef.current.rotation.x += (-pointer.y * 0.06 - parallaxRef.current.rotation.x) * k;
      parallaxRef.current.rotation.y += (pointer.x * 0.1 - parallaxRef.current.rotation.y) * k;
    }
  });

  return (
    <group ref={parallaxRef}>
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.16}
          vertexColors
          transparent
          opacity={0.9}
          sizeAttenuation
          depthWrite={false}
        />
      </points>
    </group>
  );
}
