import { useEffect, useRef, type ReactNode } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

interface DragRotateProps {
  children: ReactNode;
  autoRotate?: boolean;
}

/**
 * Horizontal drag-to-spin with inertia, for touch devices.
 * Unlike OrbitControls it doesn't force `touch-action: none`; the canvas wrapper
 * uses `pan-y`, so vertical swipes on the hero still scroll the page.
 */
export default function DragRotate({ children, autoRotate = true }: DragRotateProps) {
  const ref = useRef<THREE.Group>(null);
  const gl = useThree((s) => s.gl);
  const drag = useRef({ active: false, lastX: 0, velocity: 0 });

  useEffect(() => {
    const el = gl.domElement;

    const onDown = (e: PointerEvent) => {
      drag.current.active = true;
      drag.current.lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      const d = drag.current;
      if (!d.active || !ref.current) return;
      const dx = e.clientX - d.lastX;
      d.lastX = e.clientX;
      d.velocity = dx * 0.006;
      ref.current.rotation.y += d.velocity;
    };
    const onUp = () => {
      drag.current.active = false;
    };

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('pointerleave', onUp);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('pointerleave', onUp);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const d = drag.current;
    if (!ref.current || d.active) return;
    ref.current.rotation.y += d.velocity;
    d.velocity *= Math.exp(-delta * 4);
    if (autoRotate) ref.current.rotation.y += delta * 0.05;
  });

  return <group ref={ref}>{children}</group>;
}
