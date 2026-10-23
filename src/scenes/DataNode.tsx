import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';

interface DataNodeProps {
  position: [number, number, number];
  label: string;
  color: string;
  onClick: () => void;
}

/** A floating data node orbiting near the Earth. */
export default function DataNode({ position, label, color, onClick }: DataNodeProps) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.position.y = position[1] + Math.sin(t * 0.8 + position[0]) * 0.15;
  });

  return (
    <group ref={groupRef} position={position}>
      <mesh onClick={onClick}>
        <octahedronGeometry args={[0.12, 0]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.6}
          roughness={0.3}
          metalness={0.7}
        />
      </mesh>
      <Html
        center
        distanceFactor={8}
        style={{
          pointerEvents: 'none',
          userSelect: 'none',
        }}
      >
        <div
          style={{
            background: 'rgba(10,10,30,0.8)',
            border: `1px solid ${color}`,
            borderRadius: 8,
            padding: '4px 10px',
            fontSize: 11,
            fontFamily: '"JetBrains Mono", monospace',
            color: '#e8e8f0',
            whiteSpace: 'nowrap',
            backdropFilter: 'blur(8px)',
          }}
        >
          {label}
        </div>
      </Html>
    </group>
  );
}
