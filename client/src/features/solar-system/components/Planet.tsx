import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SolarSystemBodyState } from '../data/solarSystemAdapter';
import type { PlanetTextureBundle } from '../textures/planetTextures';

interface PlanetProps {
  body: SolarSystemBodyState;
  textures: PlanetTextureBundle | undefined;
  isSelected: boolean;
  reducedMotion: boolean;
  moonPhaseAngleDeg?: number;
  onSelect: () => void;
}

const ATMOSPHERE_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const ATMOSPHERE_FRAGMENT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  void main() {
    float rim = pow(max(0.0, 0.78 - dot(normalize(vNormal), normalize(vViewPosition))), 3.0);
    gl_FragColor = vec4(vec3(0.32, 0.66, 1.0), rim * 0.72);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function createSaturnRingGeometry(innerRadius: number, outerRadius: number): THREE.RingGeometry {
  const geo = new THREE.RingGeometry(innerRadius, outerRadius, 96, 1);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const v3 = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v3.fromBufferAttribute(pos, i);
    const radius = v3.length();
    const u = (radius - innerRadius) / (outerRadius - innerRadius);
    uv.setXY(i, Math.max(0, Math.min(1, u)), 0.5);
  }
  uv.needsUpdate = true;
  return geo;
}

export function Planet({
  body,
  textures,
  isSelected,
  reducedMotion,
  moonPhaseAngleDeg = 0,
  onSelect,
}: PlanetProps) {
  const meshRef = useRef<THREE.Mesh | null>(null);
  const cloudsRef = useRef<THREE.Mesh | null>(null);
  const tiltRad = (body.meta.axialTiltDeg * Math.PI) / 180;
  const r = body.meta.visualRadius;

  const saturnRingGeo = useMemo(
    () => (body.id === 'saturn' ? createSaturnRingGeometry(r * 1.38, r * 2.48) : null),
    [body.id, r],
  );

  // Dispose custom ring geometry when unmounting
  useFrame((_, delta) => {
    if (reducedMotion) return;
    const dt = Math.min(delta, 0.1);
    if (meshRef.current) {
      meshRef.current.rotation.y += body.meta.rotationSpeed * dt;
    }
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += body.meta.rotationSpeed * 1.28 * dt;
    }
  });

  // Dispose custom ring geometry cleanly on unmount
  useEffect(() => {
    return () => {
      saturnRingGeo?.dispose();
    };
  }, [saturnRingGeo]);

  const moonAngleRad = ((body.eclipticLongitudeDeg + moonPhaseAngleDeg) * Math.PI) / 180;
  const moonPos: [number, number, number] = [
    Math.cos(moonAngleRad) * (r + 0.52),
    Math.sin(moonAngleRad) * 0.08,
    -Math.sin(moonAngleRad) * (r + 0.52),
  ];

  return (
    <group position={[body.position[0], body.position[1], body.position[2]]}>
      <group rotation={[0, 0, tiltRad]}>
        <mesh
          ref={meshRef}
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
          onPointerOver={() => {
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          <sphereGeometry args={[r, 36, 24]} />
          <meshStandardMaterial
            map={textures?.map ?? null}
            bumpMap={textures?.bumpMap ?? null}
            bumpScale={body.id === 'mercury' || body.id === 'mars' ? 0.025 : 0.015}
            color={textures?.map ? '#FFFFFF' : body.meta.color}
            roughness={body.id === 'earth' ? 0.62 : 0.82}
            metalness={0.04}
          />
        </mesh>

        {/* Earth cloud layer + Fresnel atmospheric scattering */}
        {body.id === 'earth' && textures?.cloudMap ? (
          <mesh ref={cloudsRef} scale={1.018}>
            <sphereGeometry args={[r, 32, 24]} />
            <meshStandardMaterial
              map={textures.cloudMap}
              transparent
              opacity={0.72}
              depthWrite={false}
              roughness={0.95}
            />
          </mesh>
        ) : null}

        {body.id === 'earth' ? (
          <mesh scale={1.12}>
            <sphereGeometry args={[r, 32, 24]} />
            <shaderMaterial
              vertexShader={ATMOSPHERE_VERTEX}
              fragmentShader={ATMOSPHERE_FRAGMENT}
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              side={THREE.FrontSide}
            />
          </mesh>
        ) : null}

        {/* Saturn rings */}
        {body.id === 'saturn' && saturnRingGeo && textures?.ringMap ? (
          <mesh rotation={[-Math.PI / 2, 0, 0]} geometry={saturnRingGeo}>
            <meshStandardMaterial
              map={textures.ringMap}
              transparent
              opacity={0.92}
              side={THREE.DoubleSide}
              depthWrite={false}
              roughness={0.85}
            />
          </mesh>
        ) : null}

        {/* Subtle icy ring for Uranus */}
        {body.id === 'uranus' ? (
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[r * 1.4, r * 1.62, 64]} />
            <meshBasicMaterial
              color="#9ED4E6"
              transparent
              opacity={0.22}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        ) : null}
      </group>

      {/* Schematic Moon orbiting Earth at its current lunar phase angle */}
      {body.id === 'earth' ? (
        <mesh position={moonPos}>
          <sphereGeometry args={[0.14, 16, 12]} />
          <meshStandardMaterial color="#D6DBE8" roughness={0.92} metalness={0.02} />
        </mesh>
      ) : null}

      {/* Larger invisible click target for small inner planets */}
      {r < 0.7 ? (
        <mesh
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
          onPointerOver={() => {
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          <sphereGeometry args={[0.85, 12, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      ) : null}

      {/* Selection indicator ring */}
      {isSelected ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[r * 1.5 + 0.25, r * 1.5 + 0.36, 48]} />
          <meshBasicMaterial color="#8B6CFF" transparent opacity={0.9} side={THREE.DoubleSide} />
        </mesh>
      ) : null}
    </group>
  );
}
