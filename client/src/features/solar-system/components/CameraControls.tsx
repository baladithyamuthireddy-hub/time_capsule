import { useEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { Vec3 } from '../data/solarSystemAdapter';

interface CameraControlsProps {
  focusPosition: Vec3;
  focusRadius: number;
  resetSignal: number;
  focusSignal: number;
  reducedMotion: boolean;
}

export const DEFAULT_CAMERA_POSITION: [number, number, number] = [0, 31, 46];

export function CameraControls({
  focusPosition,
  focusRadius,
  resetSignal,
  focusSignal,
  reducedMotion,
}: CameraControlsProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();

  const desiredTarget = useRef<THREE.Vector3 | null>(null);
  const desiredCameraPos = useRef<THREE.Vector3 | null>(null);

  // Smoothly glide to newly selected planet when focusSignal changes
  useEffect(() => {
    if (focusSignal === 0) return;
    const [fx, fy, fz] = focusPosition;
    const target = new THREE.Vector3(fx, fy, fz);
    const offsetDist = Math.max(5.5, focusRadius * 6.2);
    const pos = new THREE.Vector3(fx + offsetDist * 0.65, fy + offsetDist * 0.45, fz + offsetDist * 0.9);

    if (reducedMotion && controlsRef.current) {
      controlsRef.current.target.copy(target);
      camera.position.copy(pos);
      controlsRef.current.update();
      desiredTarget.current = null;
      desiredCameraPos.current = null;
      return;
    }

    desiredTarget.current = target;
    desiredCameraPos.current = pos;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusSignal]);

  // Reset camera overview
  useEffect(() => {
    if (resetSignal === 0) return;
    const target = new THREE.Vector3(0, 0, 0);
    const pos = new THREE.Vector3(...DEFAULT_CAMERA_POSITION);

    if (reducedMotion && controlsRef.current) {
      controlsRef.current.target.copy(target);
      camera.position.copy(pos);
      controlsRef.current.update();
      desiredTarget.current = null;
      desiredCameraPos.current = null;
      return;
    }

    desiredTarget.current = target;
    desiredCameraPos.current = pos;
  }, [resetSignal, camera, reducedMotion]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls || !desiredTarget.current || !desiredCameraPos.current) return;

    const alpha = Math.min(1, delta * 3.8);
    controls.target.lerp(desiredTarget.current, alpha);
    camera.position.lerp(desiredCameraPos.current, alpha);
    controls.update();

    if (
      controls.target.distanceTo(desiredTarget.current) < 0.05 &&
      camera.position.distanceTo(desiredCameraPos.current) < 0.08
    ) {
      desiredTarget.current = null;
      desiredCameraPos.current = null;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.06}
      enablePan
      enableRotate
      enableZoom
      minDistance={2.8}
      maxDistance={92}
      onStart={() => {
        // Cancel automatic camera glide immediately when the user interacts
        desiredTarget.current = null;
        desiredCameraPos.current = null;
      }}
    />
  );
}
