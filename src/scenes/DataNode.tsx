import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface DataNodeProps {
  position: [number, number, number];
  label: string;
  color: string;
  onClick: () => void;
  animate?: boolean;
}

const LABEL_FONT = '500 30px "JetBrains Mono", "SF Mono", monospace';
const LABEL_HEIGHT = 0.2; // world units

/** Render a glassy pill label to a canvas texture (cheaper and steadier than DOM overlays). */
function createLabelTexture(label: string, color: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  const padX = 22;
  ctx.font = LABEL_FONT;
  const width = Math.ceil(ctx.measureText(label).width) + padX * 2;
  canvas.width = width;
  canvas.height = 56;

  ctx.font = LABEL_FONT;
  ctx.fillStyle = 'rgba(10, 10, 30, 0.82)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(1, 1, width - 2, 54, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#e8e8f0';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, padX, 29);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** A floating data node near the Earth that scrolls to its section on click. */
export default function DataNode({ position, label, color, onClick, animate = true }: DataNodeProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);

  // Draw once the web font is ready (or after a short wait) so labels use JetBrains Mono.
  useEffect(() => {
    let tex: THREE.CanvasTexture | null = null;
    let cancelled = false;
    const fontReady = Promise.race([
      document.fonts?.load(LABEL_FONT) ?? Promise.resolve(),
      new Promise((r) => setTimeout(r, 1500)),
    ]);
    fontReady
      .catch(() => undefined)
      .then(() => {
        if (cancelled) return;
        tex = createLabelTexture(label, color);
        setTexture(tex);
      });
    return () => {
      cancelled = true;
      tex?.dispose();
    };
  }, [label, color]);

  useFrame(({ clock }) => {
    if (!groupRef.current || !animate) return;
    const t = clock.getElapsedTime();
    groupRef.current.position.y = position[1] + Math.sin(t * 0.8 + position[0]) * 0.15;
  });

  const hover = (on: boolean) => () => {
    document.body.style.cursor = on ? 'pointer' : '';
  };

  return (
    <group ref={groupRef} position={position}>
      <mesh onClick={onClick} onPointerOver={hover(true)} onPointerOut={hover(false)}>
        <octahedronGeometry args={[0.12, 0]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.6}
          roughness={0.3}
          metalness={0.7}
        />
      </mesh>
      {texture && (
        <sprite
          position={[0, 0.26, 0]}
          scale={[(LABEL_HEIGHT * texture.image.width) / texture.image.height, LABEL_HEIGHT, 1]}
          onClick={onClick}
          onPointerOver={hover(true)}
          onPointerOut={hover(false)}
        >
          <spriteMaterial map={texture} transparent depthWrite={false} />
        </sprite>
      )}
    </group>
  );
}
