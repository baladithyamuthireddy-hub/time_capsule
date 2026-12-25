import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface SunProps {
  radius: number;
  isSelected: boolean;
  reducedMotion: boolean;
  onSelect: () => void;
}

const SUN_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = normalize(position);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const SUN_FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying vec3 vLocalPos;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  void main() {
    vec3 p = vLocalPos * 4.5 + vec3(uTime * 0.08, -uTime * 0.06, uTime * 0.05);
    float n1 = noise(p);
    float n2 = noise(p * 2.1 - uTime * 0.12);
    float plasma = n1 * 0.65 + n2 * 0.35;

    vec3 core = vec3(1.0, 0.96, 0.80);
    vec3 mid = vec3(0.98, 0.72, 0.30);
    vec3 rimCol = vec3(0.92, 0.44, 0.16);

    vec3 color = mix(mid, core, smoothstep(0.32, 0.82, plasma));
    float fresnel = pow(1.0 - max(0.0, dot(normalize(vNormal), normalize(vViewPosition))), 2.2);
    color = mix(color, rimCol, fresnel * 0.7);

    gl_FragColor = vec4(color * 1.18, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const CORONA_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const CORONA_FRAGMENT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  void main() {
    float intensity = pow(max(0.0, 0.72 - dot(normalize(vNormal), normalize(vViewPosition))), 2.6);
    vec3 glow = mix(vec3(0.95, 0.68, 0.28), vec3(0.55, 0.42, 1.0), 0.18);
    gl_FragColor = vec4(glow, intensity * 0.52);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function Sun({ radius, isSelected, reducedMotion, onSelect }: SunProps) {
  const matRef = useRef<THREE.ShaderMaterial | null>(null);

  const sunUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  useFrame((_, delta) => {
    if (!reducedMotion && matRef.current?.uniforms.uTime) {
      matRef.current.uniforms.uTime.value += Math.min(delta, 0.1);
    }
  });

  return (
    <group>
      {/* Solar key light (decay=0 keeps outer planets clearly legible while retaining terminators) */}
      <pointLight position={[0, 0, 0]} intensity={2.45} color="#FFF3DC" decay={0} />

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
        <sphereGeometry args={[radius, 48, 32]} />
        <shaderMaterial
          ref={matRef}
          uniforms={sunUniforms}
          vertexShader={SUN_VERTEX}
          fragmentShader={SUN_FRAGMENT}
        />
      </mesh>

      {/* Soft additive corona halo */}
      <mesh scale={1.48}>
        <sphereGeometry args={[radius, 32, 24]} />
        <shaderMaterial
          vertexShader={CORONA_VERTEX}
          fragmentShader={CORONA_FRAGMENT}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.BackSide}
        />
      </mesh>

      {isSelected ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[radius + 0.55, radius + 0.68, 64]} />
          <meshBasicMaterial color="#D9B66C" transparent opacity={0.78} side={THREE.DoubleSide} />
        </mesh>
      ) : null}
    </group>
  );
}
