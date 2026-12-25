import * as THREE from 'three';
import type { SolarBodyId } from '../data/planetMetadata';

export interface PlanetTextureBundle {
  map: THREE.CanvasTexture;
  bumpMap?: THREE.CanvasTexture;
  cloudMap?: THREE.CanvasTexture;
  ringMap?: THREE.CanvasTexture;
}

export interface TextureLibrary {
  bodies: Partial<Record<SolarBodyId, PlanetTextureBundle>>;
  dispose: () => void;
}

/** Deterministic PRNG (Mulberry32) so procedural planets look consistent across renders. */
function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix: number, iy: number, seed: number): number {
  let h = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function smoothNoise(x: number, y: number, periodX: number, seed: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const wx0 = ((x0 % periodX) + periodX) % periodX;
  const wx1 = (((x0 + 1) % periodX) + periodX) % periodX;

  const n00 = hash2D(wx0, y0, seed);
  const n10 = hash2D(wx1, y0, seed);
  const n01 = hash2D(wx0, y0 + 1, seed);
  const n11 = hash2D(wx1, y0 + 1, seed);

  const nx0 = n00 + (n10 - n00) * ux;
  const nx1 = n01 + (n11 - n01) * ux;
  return nx0 + (nx1 - nx0) * uy;
}

function fbm(
  u: number,
  v: number,
  baseFreqX: number,
  baseFreqY: number,
  octaves: number,
  seed: number,
): number {
  let value = 0;
  let amplitude = 0.5;
  let norm = 0;
  let fx = baseFreqX;
  let fy = baseFreqY;
  for (let i = 0; i < octaves; i++) {
    value += amplitude * smoothNoise(u * fx, v * fy, fx, seed + i * 31);
    norm += amplitude;
    amplitude *= 0.5;
    fx *= 2;
    fy *= 2;
  }
  return value / norm;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function mixRgb(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  t: number,
): [number, number, number] {
  const k = Math.max(0, Math.min(1, t));
  return [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k,
  ];
}

function configureColorTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function configureLinearTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function makeCrateredPlanet(
  width: number,
  height: number,
  seed: number,
  lowRgb: readonly [number, number, number],
  highRgb: readonly [number, number, number],
  craterCount: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const colorCanvas = createCanvas(width, height);
  const bumpCanvas = createCanvas(width, height);
  const cCtx = colorCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;

  const cImg = cCtx.createImageData(width, height);
  const bImg = bCtx.createImageData(width, height);

  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const n = fbm(u, v, 8, 4, 4, seed);
      const rgb = mixRgb(lowRgb, highRgb, n);
      const idx = (y * width + x) * 4;
      cImg.data[idx] = clampByte(rgb[0]);
      cImg.data[idx + 1] = clampByte(rgb[1]);
      cImg.data[idx + 2] = clampByte(rgb[2]);
      cImg.data[idx + 3] = 255;

      const bVal = clampByte(n * 210);
      bImg.data[idx] = bVal;
      bImg.data[idx + 1] = bVal;
      bImg.data[idx + 2] = bVal;
      bImg.data[idx + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const rng = mulberry32(seed + 999);
  for (let i = 0; i < craterCount; i++) {
    const cx = rng() * width;
    const cy = (0.1 + rng() * 0.8) * height;
    const r = (1.5 + rng() * rng() * 8) * (width / 512);
    cCtx.beginPath();
    cCtx.arc(cx, cy, r, 0, Math.PI * 2);
    cCtx.fillStyle = `rgba(30, 32, 38, ${(0.08 + rng() * 0.14).toFixed(2)})`;
    cCtx.fill();
    cCtx.strokeStyle = `rgba(230, 232, 238, ${(0.06 + rng() * 0.1).toFixed(2)})`;
    cCtx.lineWidth = 0.8;
    cCtx.stroke();

    bCtx.beginPath();
    bCtx.arc(cx, cy, r, 0, Math.PI * 2);
    bCtx.fillStyle = 'rgba(40,40,40,0.45)';
    bCtx.fill();
    bCtx.strokeStyle = 'rgba(240,240,240,0.35)';
    bCtx.lineWidth = 1;
    bCtx.stroke();
  }

  return {
    map: configureColorTexture(colorCanvas),
    bumpMap: configureLinearTexture(bumpCanvas),
  };
}

function makeEarthTextures(width: number, height: number): PlanetTextureBundle {
  const colorCanvas = createCanvas(width, height);
  const bumpCanvas = createCanvas(width, height);
  const cloudCanvas = createCanvas(width, height);

  const cCtx = colorCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;
  const clCtx = cloudCanvas.getContext('2d')!;

  const cImg = cCtx.createImageData(width, height);
  const bImg = bCtx.createImageData(width, height);
  const clImg = clCtx.createImageData(width, height);

  for (let y = 0; y < height; y++) {
    const v = y / height;
    const lat = Math.abs(v - 0.5) * 2; // 0 equator, 1 poles
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const elevation = fbm(u, v, 6, 3, 5, 42);
      const moisture = fbm(u + 0.3, v + 0.1, 8, 4, 3, 108);
      const clouds = fbm(u, v, 10, 5, 4, 211);
      const idx = (y * width + x) * 4;

      let rgb: [number, number, number];
      let bump = 25;

      if (lat > 0.84 - elevation * 0.08) {
        rgb = [228, 236, 245];
        bump = 110;
      } else if (elevation < 0.515) {
        const depth = elevation / 0.515;
        rgb = mixRgb([12, 34, 86], [28, 96, 168], depth * depth);
        bump = 20;
      } else {
        const landH = (elevation - 0.515) / 0.485;
        if (landH > 0.62) {
          rgb = mixRgb([120, 114, 102], [202, 206, 214], (landH - 0.62) / 0.38);
        } else if (moisture < 0.44 && lat < 0.45) {
          rgb = mixRgb([178, 154, 106], [136, 128, 88], moisture / 0.44);
        } else {
          rgb = mixRgb([44, 98, 56], [88, 134, 72], landH / 0.62);
        }
        bump = clampByte(70 + landH * 175);
      }

      cImg.data[idx] = clampByte(rgb[0]);
      cImg.data[idx + 1] = clampByte(rgb[1]);
      cImg.data[idx + 2] = clampByte(rgb[2]);
      cImg.data[idx + 3] = 255;

      bImg.data[idx] = bump;
      bImg.data[idx + 1] = bump;
      bImg.data[idx + 2] = bump;
      bImg.data[idx + 3] = 255;

      const cloudAlpha = Math.max(0, Math.min(1, (clouds - 0.53) * 3.1));
      clImg.data[idx] = 240;
      clImg.data[idx + 1] = 245;
      clImg.data[idx + 2] = 252;
      clImg.data[idx + 3] = clampByte(cloudAlpha * 185);
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  clCtx.putImageData(clImg, 0, 0);

  return {
    map: configureColorTexture(colorCanvas),
    bumpMap: configureLinearTexture(bumpCanvas),
    cloudMap: configureColorTexture(cloudCanvas),
  };
}

function makeMarsTextures(width: number, height: number): PlanetTextureBundle {
  const colorCanvas = createCanvas(width, height);
  const bumpCanvas = createCanvas(width, height);
  const cCtx = colorCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;
  const cImg = cCtx.createImageData(width, height);
  const bImg = bCtx.createImageData(width, height);

  for (let y = 0; y < height; y++) {
    const v = y / height;
    const lat = Math.abs(v - 0.5) * 2;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const n = fbm(u, v, 8, 4, 4, 307);
      const idx = (y * width + x) * 4;
      const rgb =
        lat > 0.89 - n * 0.05
          ? ([232, 224, 214] as [number, number, number])
          : mixRgb([122, 54, 36], [218, 126, 86], n);
      cImg.data[idx] = clampByte(rgb[0]);
      cImg.data[idx + 1] = clampByte(rgb[1]);
      cImg.data[idx + 2] = clampByte(rgb[2]);
      cImg.data[idx + 3] = 255;

      const bVal = clampByte(n * 225);
      bImg.data[idx] = bVal;
      bImg.data[idx + 1] = bVal;
      bImg.data[idx + 2] = bVal;
      bImg.data[idx + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  return {
    map: configureColorTexture(colorCanvas),
    bumpMap: configureLinearTexture(bumpCanvas),
  };
}

function makeBandedGasGiant(
  width: number,
  height: number,
  seed: number,
  palette: readonly (readonly [number, number, number])[],
  turbulence: number,
  withGreatRedSpot = false,
): THREE.CanvasTexture {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(width, height);

  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const swirl = (fbm(u, v, 8, 6, 3, seed) - 0.5) * turbulence;
      const bandPos = Math.max(0, Math.min(0.999, ((v * 5 + swirl) % 1 + 1) % 1));
      const bandWave = (Math.sin((v + swirl) * Math.PI * 10) * 0.5 + 0.5) * 0.6 + bandPos * 0.4;
      const scaled = bandWave * (palette.length - 1);
      const i0 = Math.floor(scaled);
      const i1 = Math.min(palette.length - 1, i0 + 1);
      let rgb = mixRgb(palette[i0]!, palette[i1]!, scaled - i0);

      if (withGreatRedSpot) {
        const dx = (u - 0.58) / 0.068;
        const dy = (v - 0.63) / 0.046;
        const dist = Math.hypot(dx, dy);
        if (dist < 1) {
          const blend = (1 - dist * dist) * 0.82;
          rgb = mixRgb(rgb, [196, 88, 62], blend);
        }
      }

      const idx = (y * width + x) * 4;
      img.data[idx] = clampByte(rgb[0]);
      img.data[idx + 1] = clampByte(rgb[1]);
      img.data[idx + 2] = clampByte(rgb[2]);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return configureColorTexture(canvas);
}

function makeSaturnRingTexture(): THREE.CanvasTexture {
  const width = 512;
  const height = 16;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(width, height);

  for (let x = 0; x < width; x++) {
    const t = x / (width - 1); // 0 inner edge, 1 outer edge
    let alpha = 0;
    let rgb: [number, number, number] = [214, 196, 152];

    if (t < 0.08) {
      alpha = 0;
    } else if (t < 0.24) {
      // Inner C ring (faint translucent)
      alpha = 0.25 + (t - 0.08) * 1.1;
      rgb = [164, 148, 122];
    } else if (t < 0.59) {
      // Bright B ring
      const ripple = Math.sin(t * 240) * 0.08 + Math.sin(t * 95) * 0.06;
      alpha = 0.85 + ripple;
      rgb = mixRgb([228, 210, 168], [198, 176, 134], Math.sin(t * 70) * 0.5 + 0.5);
    } else if (t < 0.67) {
      // Cassini Division
      alpha = 0.06;
      rgb = [90, 84, 72];
    } else if (t < 0.94) {
      // Outer A ring
      const ripple = Math.sin(t * 180) * 0.06;
      alpha = 0.62 + ripple;
      rgb = mixRgb([196, 182, 148], [170, 156, 128], Math.cos(t * 110) * 0.5 + 0.5);
    } else if (t < 0.97) {
      alpha = 0.08;
    }

    const aByte = clampByte(alpha * 255);
    for (let y = 0; y < height; y++) {
      const idx = (y * width + x) * 4;
      img.data[idx] = clampByte(rgb[0]);
      img.data[idx + 1] = clampByte(rgb[1]);
      img.data[idx + 2] = clampByte(rgb[2]);
      img.data[idx + 3] = aByte;
    }
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an original, self-contained procedural PBR texture library for all
 * eight planets using Canvas2D (no external downloads or third-party assets).
 * Call `dispose()` on unmount to release GPU memory cleanly.
 */
export function createPlanetTextureLibrary(isCompactDevice: boolean): TextureLibrary {
  const width = isCompactDevice ? 256 : 512;
  const height = isCompactDevice ? 128 : 256;

  const bodies: Partial<Record<SolarBodyId, PlanetTextureBundle>> = {
    mercury: makeCrateredPlanet(width, height, 11, [104, 108, 118], [186, 190, 198], 42),
    venus: {
      map: makeBandedGasGiant(
        width,
        height,
        29,
        [
          [186, 148, 96],
          [224, 196, 144],
          [240, 222, 184],
          [198, 162, 110],
        ],
        0.18,
      ),
    },
    earth: makeEarthTextures(width, height),
    mars: makeMarsTextures(width, height),
    jupiter: {
      map: makeBandedGasGiant(
        width,
        height,
        73,
        [
          [138, 110, 88],
          [218, 194, 162],
          [182, 128, 92],
          [232, 218, 194],
          [156, 124, 98],
        ],
        0.09,
        true,
      ),
    },
    saturn: {
      map: makeBandedGasGiant(
        width,
        height,
        131,
        [
          [176, 158, 118],
          [224, 206, 162],
          [238, 226, 188],
          [192, 174, 134],
        ],
        0.05,
      ),
      ringMap: makeSaturnRingTexture(),
    },
    uranus: {
      map: makeBandedGasGiant(
        width,
        height,
        193,
        [
          [116, 186, 204],
          [152, 212, 226],
          [134, 198, 214],
        ],
        0.04,
      ),
    },
    neptune: {
      map: makeBandedGasGiant(
        width,
        height,
        241,
        [
          [42, 78, 186],
          [72, 116, 224],
          [98, 148, 240],
          [50, 92, 204],
        ],
        0.08,
      ),
    },
  };

  const dispose = () => {
    for (const bundle of Object.values(bodies)) {
      if (!bundle) continue;
      bundle.map.dispose();
      bundle.bumpMap?.dispose();
      bundle.cloudMap?.dispose();
      bundle.ringMap?.dispose();
    }
  };

  return { bodies, dispose };
}

/**
 * Generates an original procedural lunar maria + cratered highlands albedo
 * (SRGB) and bump map (linear) for close-up WebGL Moon rendering.
 */
export function makeMoonTextures(
  width = 512,
  height = 256,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture; dispose: () => void } {
  const colorCanvas = createCanvas(width, height);
  const bumpCanvas = createCanvas(width, height);
  const cCtx = colorCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;

  const cImg = cCtx.createImageData(width, height);
  const bImg = bCtx.createImageData(width, height);

  // Subtle placement of broad lunar maria basins on the camera-facing hemisphere
  const maria = [
    { u: 0.42, v: 0.36, ru: 0.11, rv: 0.13, depth: 0.34 }, // Mare Imbrium-like
    { u: 0.56, v: 0.41, ru: 0.08, rv: 0.1, depth: 0.32 }, // Mare Serenitatis / Tranquillitatis-like
    { u: 0.33, v: 0.52, ru: 0.1, rv: 0.15, depth: 0.3 }, // Oceanus Procellarum-like
    { u: 0.59, v: 0.56, ru: 0.07, rv: 0.08, depth: 0.28 },
    { u: 0.48, v: 0.62, ru: 0.09, rv: 0.08, depth: 0.22 },
    { u: 0.67, v: 0.43, ru: 0.05, rv: 0.06, depth: 0.28 },
  ];

  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const base = fbm(u, v, 10, 5, 5, 701);
      const micro = fbm(u + 0.17, v + 0.09, 28, 14, 3, 919);

      let mareMask = 0;
      for (const m of maria) {
        const dx = (u - m.u) / m.ru;
        const dy = (v - m.v) / m.rv;
        const d = Math.hypot(dx, dy) + (base - 0.5) * 0.48;
        if (d < 1.0) {
          mareMask = Math.max(mareMask, (1 - d * d) * m.depth);
        }
      }

      const highland = 0.72 + base * 0.2 + (micro - 0.5) * 0.14;
      const shade = Math.max(0.28, Math.min(0.96, highland - mareMask));
      // Cool-silver lunar regolith palette
      const r = clampByte(shade * 238);
      const g = clampByte(shade * 236);
      const b = clampByte(shade * 244);

      const idx = (y * width + x) * 4;
      cImg.data[idx] = r;
      cImg.data[idx + 1] = g;
      cImg.data[idx + 2] = b;
      cImg.data[idx + 3] = 255;

      const bump = clampByte((base * 0.6 + micro * 0.4 - mareMask * 0.35) * 230);
      bImg.data[idx] = bump;
      bImg.data[idx + 1] = bump;
      bImg.data[idx + 2] = bump;
      bImg.data[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  const rng = mulberry32(424242);
  const craterCount = Math.round(95 * (width / 512));
  for (let i = 0; i < craterCount; i++) {
    const cx = rng() * width;
    const cy = (0.08 + rng() * 0.84) * height;
    const r = (1.6 + rng() * rng() * 14) * (width / 512);

    cCtx.beginPath();
    cCtx.arc(cx, cy, r, 0, Math.PI * 2);
    cCtx.fillStyle = `rgba(52, 56, 68, ${(0.08 + rng() * 0.16).toFixed(2)})`;
    cCtx.fill();
    cCtx.strokeStyle = `rgba(236, 238, 246, ${(0.09 + rng() * 0.14).toFixed(2)})`;
    cCtx.lineWidth = r > 5 ? 1.2 : 0.7;
    cCtx.stroke();

    bCtx.beginPath();
    bCtx.arc(cx, cy, r, 0, Math.PI * 2);
    bCtx.fillStyle = 'rgba(35,35,35,0.52)';
    bCtx.fill();
    bCtx.strokeStyle = 'rgba(245,245,245,0.42)';
    bCtx.lineWidth = r > 5 ? 1.3 : 0.8;
    bCtx.stroke();
  }

  const map = configureColorTexture(colorCanvas);
  const bumpMap = configureLinearTexture(bumpCanvas);
  return {
    map,
    bumpMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
    },
  };
}
