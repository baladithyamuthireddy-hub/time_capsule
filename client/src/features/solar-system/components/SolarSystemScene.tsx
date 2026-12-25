import { useEffect, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import type { SolarBodyId } from '../data/planetMetadata';
import type { SolarSystemSnapshot } from '../data/solarSystemAdapter';
import { createPlanetTextureLibrary } from '../textures/planetTextures';
import { CameraControls, DEFAULT_CAMERA_POSITION } from './CameraControls';
import { OrbitalPath } from './OrbitalPath';
import { Planet } from './Planet';
import { Sun } from './Sun';

interface SceneStarfieldProps {
  count: number;
}

function SceneStarfield({ count }: SceneStarfieldProps) {
  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const palette = [
      new THREE.Color('#F2F4FA'),
      new THREE.Color('#BFD6FF'),
      new THREE.Color('#D8C8FF'),
      new THREE.Color('#F2DCB0'),
    ];

    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random shell spread around the solar system
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const s3 = Math.sin(i * 39.346) * 43758.5453;
      const u = s1 - Math.floor(s1);
      const v = s2 - Math.floor(s2);
      const w = s3 - Math.floor(s3);

      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = 95 + w * 95;

      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const col = palette[i % 11 === 0 ? 3 : i % 6 === 0 ? 2 : i % 3 === 0 ? 1 : 0]!;
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [count]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <points geometry={geometry}>
      <pointsMaterial
        size={0.55}
        sizeAttenuation
        vertexColors
        transparent
        opacity={0.78}
        depthWrite={false}
      />
    </points>
  );
}

interface SolarSystemContentProps {
  snapshot: SolarSystemSnapshot;
  selectedBody: SolarBodyId;
  onSelectBody: (id: SolarBodyId) => void;
  focusSignal: number;
  resetSignal: number;
  isCompactDevice: boolean;
  reducedMotion: boolean;
}

function SolarSystemContent({
  snapshot,
  selectedBody,
  onSelectBody,
  focusSignal,
  resetSignal,
  isCompactDevice,
  reducedMotion,
}: SolarSystemContentProps) {
  const textureLibrary = useMemo(
    () => createPlanetTextureLibrary(isCompactDevice),
    [isCompactDevice],
  );

  useEffect(() => {
    return () => {
      textureLibrary.dispose();
    };
  }, [textureLibrary]);

  const focused =
    snapshot.bodies.find((b) => b.id === selectedBody) ?? snapshot.bodies[0]!;

  return (
    <>
      <color attach="background" args={['#050914']} />
      <hemisphereLight args={['#B9C8F5', '#101830', 0.34]} />
      <ambientLight intensity={0.14} color="#C7D2F0" />

      <SceneStarfield count={isCompactDevice ? 650 : 1200} />

      {snapshot.bodies.map((body) =>
        body.id === 'sun' ? (
          <Sun
            key="sun"
            radius={body.meta.visualRadius}
            isSelected={selectedBody === 'sun'}
            reducedMotion={reducedMotion}
            onSelect={() => onSelectBody('sun')}
          />
        ) : (
          <group key={body.id}>
            <OrbitalPath
              orbitRadius={body.meta.orbitRadius}
              inclinationDeg={body.meta.orbitInclinationDeg}
              isSelected={selectedBody === body.id}
              accentColor={body.meta.color}
            />
            <Planet
              body={body}
              textures={textureLibrary.bodies[body.id]}
              isSelected={selectedBody === body.id}
              reducedMotion={reducedMotion}
              moonPhaseAngleDeg={snapshot.moonPhaseAngleDeg}
              onSelect={() => onSelectBody(body.id)}
            />
          </group>
        ),
      )}

      <CameraControls
        focusPosition={focused.position}
        focusRadius={focused.meta.visualRadius}
        focusSignal={focusSignal}
        resetSignal={resetSignal}
        reducedMotion={reducedMotion}
      />
    </>
  );
}

interface SolarSystemSceneProps {
  snapshot: SolarSystemSnapshot;
  selectedBody: SolarBodyId;
  onSelectBody: (id: SolarBodyId) => void;
  focusSignal: number;
  resetSignal: number;
  isCompactDevice: boolean;
  reducedMotion: boolean;
  onContextLost: () => void;
}

export function SolarSystemScene({
  snapshot,
  selectedBody,
  onSelectBody,
  focusSignal,
  resetSignal,
  isCompactDevice,
  reducedMotion,
  onContextLost,
}: SolarSystemSceneProps) {
  return (
    <Canvas
      dpr={isCompactDevice ? [1, 1.5] : [1, 2]}
      camera={{ position: DEFAULT_CAMERA_POSITION, fov: 46, near: 0.1, far: 360 }}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: isCompactDevice ? 'default' : 'high-performance',
      }}
      onCreated={({ gl }) => {
        const handleLost = (event: Event) => {
          event.preventDefault();
          onContextLost();
        };
        gl.domElement.addEventListener('webglcontextlost', handleLost, false);
      }}
      aria-label="Interactive 3D heliocentric solar system"
      role="img"
      className="h-full w-full"
    >
      <SolarSystemContent
        snapshot={snapshot}
        selectedBody={selectedBody}
        onSelectBody={onSelectBody}
        focusSignal={focusSignal}
        resetSignal={resetSignal}
        isCompactDevice={isCompactDevice}
        reducedMotion={reducedMotion}
      />
    </Canvas>
  );
}
