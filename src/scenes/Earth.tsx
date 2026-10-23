import { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
// NASA Visible Earth "Blue Marble" land/ocean/ice map, 2048x1024. Public domain.
import earthTexturePath from '../assets/textures/earth_blue_marble_2048.jpg';

interface EarthProps {
  segments?: number;
  autoRotate?: boolean;
  /** Called once the texture has loaded and the globe is mounted. */
  onReady?: () => void;
}

/** 3D Earth with atmosphere glow and slow axial rotation. */
export default function Earth({ segments = 64, autoRotate = true, onReady }: EarthProps) {
  const meshRef = useRef<THREE.Mesh>(null);

  const texture = useTexture(earthTexturePath, (t) => {
    for (const tex of Array.isArray(t) ? t : [t]) {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
    }
  });

  useEffect(() => {
    onReady?.();
  }, [onReady]);

  /* Atmosphere shader */
  const atmosphereMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: `
          varying vec3 vNormal;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec3 vNormal;
          void main() {
            float intensity = pow(0.65 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.5);
            gl_FragColor = vec4(0.3, 0.6, 1.0, 1.0) * intensity;
          }
        `,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
      }),
    [],
  );

  useEffect(() => () => atmosphereMaterial.dispose(), [atmosphereMaterial]);

  useFrame((_, delta) => {
    if (autoRotate && meshRef.current) {
      meshRef.current.rotation.y += delta * 0.06;
    }
  });

  return (
    <group rotation={[0, 0, 0.41]}>
      {/* Earth sphere (tilted ~23.4°) */}
      <mesh ref={meshRef}>
        <sphereGeometry args={[2, segments, segments]} />
        <meshStandardMaterial map={texture} roughness={0.8} metalness={0.1} />
      </mesh>

      {/* Atmosphere glow (view-dependent, so it doesn't need to rotate) */}
      <mesh scale={1.15}>
        <sphereGeometry args={[2, segments, segments]} />
        <primitive object={atmosphereMaterial} attach="material" />
      </mesh>
    </group>
  );
}
