import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { makeMoonTextures } from '../solar-system/textures/planetTextures';

interface MoonShaderMeshProps {
  position: readonly [number, number, number];
  radius: number;
  phaseAngleDeg: number;
  isCompactDevice: boolean;
  reducedMotion: boolean;
}

const MOON_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewNormal;

  void main() {
    vUv = uv;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/**
 * Physically inspired lunar terminator shader using the real calculated
 * elongation/phase angle (0=New, 90=First Quarter right-lit, 180=Full, 270=Last Quarter left-lit)
 * oriented in camera view space so the Moon disc always shows its true birth-date phase.
 */
const MOON_FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  uniform sampler2D uBumpMap;
  uniform vec3 uSunDirView;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewNormal;

  void main() {
    vec3 albedo = texture2D(uMap, vUv).rgb;
    float h = texture2D(uBumpMap, vUv).r;
    float hx = texture2D(uBumpMap, vUv + vec2(0.0025, 0.0)).r;
    float hy = texture2D(uBumpMap, vUv + vec2(0.0, 0.0025)).r;

    // Perturb normal slightly for subtle crater relief along the terminator
    vec3 bumpOffset = vec3((h - hx) * 2.2, (h - hy) * 2.2, 0.0);
    vec3 N = normalize(vViewNormal + bumpOffset);
    vec3 L = normalize(uSunDirView);

    float ndotl = dot(N, L);
    // Crisp lunar regolith terminator (airless body has sharper falloff than Earth)
    float lit = smoothstep(-0.04, 0.14, ndotl);
    float microRelief = smoothstep(-0.1, 0.65, ndotl);

    // Subtle cool earthshine on the shadowed hemisphere so the lunar disc reads clearly
    vec3 earthshine = albedo * vec3(0.06, 0.08, 0.14);
    vec3 sunlit = albedo * (0.28 + 0.92 * microRelief) * vec3(1.02, 1.0, 0.97);
    vec3 col = mix(earthshine, sunlit, lit);

    // Subtle silver limb highlight on the sunlit rim
    float rim = pow(1.0 - max(0.0, vViewNormal.z), 3.2);
    col += vec3(0.75, 0.80, 0.96) * rim * lit * 0.22;

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function MoonShaderMesh({
  position,
  radius,
  phaseAngleDeg,
  isCompactDevice,
  reducedMotion,
}: MoonShaderMeshProps) {
  const meshRef = useRef<THREE.Mesh | null>(null);
  const textures = useMemo(
    () => makeMoonTextures(isCompactDevice ? 512 : 1024, isCompactDevice ? 256 : 512),
    [isCompactDevice],
  );

  const uniforms = useMemo(() => {
    const rad = (phaseAngleDeg * Math.PI) / 180;
    // View-space sun direction: 0° = behind (-Z), 90° = right (+X), 180° = front (+Z), 270° = left (-X)
    const sunDir = new THREE.Vector3(Math.sin(rad), 0.06, -Math.cos(rad)).normalize();
    return {
      uMap: { value: textures.map },
      uBumpMap: { value: textures.bumpMap },
      uSunDirView: { value: sunDir },
    };
  }, [textures, phaseAngleDeg]);

  useEffect(() => {
    const rad = (phaseAngleDeg * Math.PI) / 180;
    uniforms.uSunDirView.value.set(Math.sin(rad), 0.06, -Math.cos(rad)).normalize();
  }, [phaseAngleDeg, uniforms]);

  useEffect(() => {
    return () => {
      textures.dispose();
    };
  }, [textures]);

  useFrame((_, delta) => {
    if (!reducedMotion && meshRef.current) {
      // Gentle subtle libration drift — keeps maria facing the viewer accurately
      meshRef.current.rotation.y += Math.min(delta, 0.1) * 0.012;
    }
  });

  return (
    <group position={[position[0], position[1], position[2]]}>
      <mesh ref={meshRef} rotation={[0, -Math.PI * 0.5, 0]}>
        <sphereGeometry args={[radius, isCompactDevice ? 48 : 64, isCompactDevice ? 32 : 48]} />
        <shaderMaterial
          uniforms={uniforms}
          vertexShader={MOON_VERTEX}
          fragmentShader={MOON_FRAGMENT}
        />
      </mesh>
    </group>
  );
}
