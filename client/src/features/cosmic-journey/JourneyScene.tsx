import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { SolarSystemSnapshot } from '../solar-system/data/solarSystemAdapter';
import { OrbitalPath } from '../solar-system/components/OrbitalPath';
import { Planet } from '../solar-system/components/Planet';
import { Sun } from '../solar-system/components/Sun';
import { createPlanetTextureLibrary } from '../solar-system/textures/planetTextures';
import { MoonShaderMesh } from './MoonShaderMesh';

export type JourneyStage = 1 | 2 | 3 | 4 | 5;

/** Total timeline duration in seconds (smooth, unhurried, skippable anytime). */
export const JOURNEY_TOTAL_SECONDS = 13.5;

function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function JourneyStarfield({ count }: { count: number }) {
  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#F8FAFC'),
      new THREE.Color('#BFDBFE'),
      new THREE.Color('#DDD6FE'),
      new THREE.Color('#FDE68A'),
    ];
    for (let i = 0; i < count; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      const s3 = Math.sin(i * 39.346) * 43758.5453;
      const u = s1 - Math.floor(s1);
      const v = s2 - Math.floor(s2);
      const w = s3 - Math.floor(s3);
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = 110 + w * 140;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      const col = palette[i % 13 === 0 ? 3 : i % 7 === 0 ? 2 : i % 3 === 0 ? 1 : 0]!;
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [count]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <points geometry={geometry}>
      <pointsMaterial
        size={0.58}
        sizeAttenuation
        vertexColors
        transparent
        opacity={0.86}
        depthWrite={false}
      />
    </points>
  );
}

interface JourneyContentProps {
  snapshot: SolarSystemSnapshot;
  isCompactDevice: boolean;
  reducedMotion: boolean;
  replayKey: number;
  onStageChange: (stage: JourneyStage) => void;
  onProgress: (fraction: number) => void;
  onComplete: () => void;
}

function JourneyContent({
  snapshot,
  isCompactDevice,
  reducedMotion,
  replayKey,
  onStageChange,
  onProgress,
  onComplete,
}: JourneyContentProps) {
  const { camera } = useThree();
  const elapsedRef = useRef(0);
  const lastStageRef = useRef<JourneyStage>(1);
  const completedRef = useRef(false);
  const lastProgressEmitRef = useRef(0);

  const textureLibrary = useMemo(
    () => createPlanetTextureLibrary(isCompactDevice),
    [isCompactDevice],
  );

  useEffect(() => {
    return () => {
      textureLibrary.dispose();
    };
  }, [textureLibrary]);

  const earthBody = useMemo(
    () => snapshot.bodies.find((b) => b.id === 'earth') ?? snapshot.bodies[0]!,
    [snapshot.bodies],
  );

  // Place our hero close-up Moon well outside planetary collisions so Earth sits in deep background
  // while camera looks strictly down -Z for 100% accurate phase-angle terminator shading.
  const moonHeroPos = useMemo<[number, number, number]>(
    () => [earthBody.position[0] + 6, earthBody.position[1] + 5.5, earthBody.position[2] + 10],
    [earthBody.position],
  );

  // Pre-allocated vectors to avoid GC pressure inside useFrame
  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpLook = useMemo(() => new THREE.Vector3(), []);

  const camKeyframes = useMemo(() => {
    const earthVec = new THREE.Vector3(
      earthBody.position[0],
      earthBody.position[1],
      earthBody.position[2],
    );
    const moonVec = new THREE.Vector3(moonHeroPos[0], moonHeroPos[1], moonHeroPos[2]);
    // Approach Earth from sunlit side offset
    const earthDir = earthVec.clone().normalize();
    const earthCamPos = earthVec
      .clone()
      .add(new THREE.Vector3(-earthDir.z * 3.1, 0.9, earthDir.x * 3.1 + 1.4));
    const earthApproachPos = earthVec.clone().add(new THREE.Vector3(0, 6, 18));

    return {
      // Scene 1: Enter deep space, Sun glows into view
      s1Pos: new THREE.Vector3(0, 2.2, 13.5),
      s1Look: new THREE.Vector3(0, 0, 0),
      // Scene 2: Pull wide to reveal all 8 planets & heliocentric orbits
      s2Pos: new THREE.Vector3(-18, 29, 44),
      s2Look: new THREE.Vector3(0, 0, 0),
      // Scene 3: Glide gracefully toward Earth
      s3StartPos: earthApproachPos,
      s3EndPos: earthCamPos,
      s3Look: earthVec,
      // Scene 4: Zoom cleanly straight onto the Moon along -Z
      s4Pos: moonVec.clone().add(new THREE.Vector3(0, 0, 5.15)),
      s4Look: moonVec,
    };
  }, [earthBody.position, moonHeroPos]);

  useEffect(() => {
    elapsedRef.current = 0;
    lastStageRef.current = 1;
    completedRef.current = false;
    lastProgressEmitRef.current = 0;
    onStageChange(1);
    onProgress(0);
    camera.position.copy(camKeyframes.s1Pos);
    camera.lookAt(camKeyframes.s1Look);
  }, [replayKey, camera, camKeyframes, onStageChange, onProgress]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.08);
    elapsedRef.current += dt;
    const t = elapsedRef.current;

    if (t - lastProgressEmitRef.current > 0.08 || t >= JOURNEY_TOTAL_SECONDS) {
      lastProgressEmitRef.current = t;
      onProgress(Math.min(1, t / JOURNEY_TOTAL_SECONDS));
    }

    let nextStage: JourneyStage = 1;
    if (t < 2.6) {
      // Scene 1: Sun reveal
      nextStage = 1;
      const p = easeInOutCubic(t / 2.6);
      tmpPos.lerpVectors(camKeyframes.s1Pos, new THREE.Vector3(0, 3.2, 10.2), p);
      tmpLook.copy(camKeyframes.s1Look);
    } else if (t < 6.0) {
      // Scene 2: Solar System reveal (all 8 planets)
      nextStage = 2;
      const p = easeInOutCubic((t - 2.6) / 3.4);
      tmpPos.lerpVectors(new THREE.Vector3(0, 3.2, 10.2), camKeyframes.s2Pos, p);
      tmpLook.copy(camKeyframes.s2Look);
    } else if (t < 8.8) {
      // Scene 3: Journey to Earth
      nextStage = 3;
      const p = easeInOutCubic((t - 6.0) / 2.8);
      tmpPos.lerpVectors(camKeyframes.s2Pos, camKeyframes.s3EndPos, p);
      tmpLook.lerpVectors(camKeyframes.s2Look, camKeyframes.s3Look, p);
    } else if (t < JOURNEY_TOTAL_SECONDS) {
      // Scene 4: Zoom directly to the historical Moon shader
      nextStage = 4;
      const p = easeInOutCubic((t - 8.8) / 2.4);
      tmpPos.lerpVectors(camKeyframes.s3EndPos, camKeyframes.s4Pos, p);
      tmpLook.lerpVectors(camKeyframes.s3Look, camKeyframes.s4Look, p);
    } else {
      // Scene 5: Hold Moon steady and trigger smooth reveal into results
      nextStage = 5;
      tmpPos.copy(camKeyframes.s4Pos);
      tmpLook.copy(camKeyframes.s4Look);
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete();
      }
    }

    if (nextStage !== lastStageRef.current) {
      lastStageRef.current = nextStage;
      onStageChange(nextStage);
    }

    camera.position.copy(tmpPos);
    camera.lookAt(tmpLook);
  });

  const noop = () => {};

  return (
    <>
      <color attach="background" args={['#040712']} />
      <hemisphereLight args={['#B9C8F5', '#101830', 0.34]} />
      <ambientLight intensity={0.14} color="#C7D2F0" />

      <JourneyStarfield count={isCompactDevice ? 700 : 1400} />

      {snapshot.bodies.map((body) =>
        body.id === 'sun' ? (
          <Sun
            key="sun"
            radius={body.meta.visualRadius}
            isSelected={false}
            reducedMotion={reducedMotion}
            onSelect={noop}
          />
        ) : (
          <group key={body.id}>
            <OrbitalPath
              orbitRadius={body.meta.orbitRadius}
              inclinationDeg={body.meta.orbitInclinationDeg}
              isSelected={body.id === 'earth'}
              accentColor="#60A5FA"
            />
            <Planet
              body={body}
              textures={textureLibrary.bodies[body.id]}
              isSelected={false}
              reducedMotion={reducedMotion}
              moonPhaseAngleDeg={snapshot.moonPhaseAngleDeg}
              onSelect={noop}
            />
          </group>
        ),
      )}

      {/* High-resolution close-up historical Moon using mathematically accurate terminator shader */}
      <MoonShaderMesh
        position={moonHeroPos}
        radius={1.48}
        phaseAngleDeg={snapshot.moonPhaseAngleDeg}
        isCompactDevice={isCompactDevice}
        reducedMotion={reducedMotion}
      />
    </>
  );
}

interface JourneySceneProps {
  snapshot: SolarSystemSnapshot;
  isCompactDevice: boolean;
  reducedMotion: boolean;
  replayKey: number;
  onStageChange: (stage: JourneyStage) => void;
  onProgress: (fraction: number) => void;
  onComplete: () => void;
  onContextLost: () => void;
}

export function JourneyScene({
  snapshot,
  isCompactDevice,
  reducedMotion,
  replayKey,
  onStageChange,
  onProgress,
  onComplete,
  onContextLost,
}: JourneySceneProps) {
  return (
    <Canvas
      dpr={isCompactDevice ? [1, 1.4] : [1, 2]}
      camera={{ position: [0, 2.2, 13.5], fov: 46, near: 0.1, far: 420 }}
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
      role="img"
      aria-label="Cinematic 3D journey through the solar system to the Moon on your birth date"
      className="h-full w-full"
    >
      <JourneyContent
        snapshot={snapshot}
        isCompactDevice={isCompactDevice}
        reducedMotion={reducedMotion}
        replayKey={replayKey}
        onStageChange={onStageChange}
        onProgress={onProgress}
        onComplete={onComplete}
      />
    </Canvas>
  );
}
