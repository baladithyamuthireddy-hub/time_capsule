import { useEffect, useRef } from 'react';
import type { ThemeMode } from '../hooks/useTheme';

interface Star {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  twinkleSpeed: number;
  twinkleOffset: number;
  driftY: number;
  paletteIndex: number;
}

const DARK_PALETTE = [
  '244, 246, 252',
  '167, 139, 250',
  '96, 165, 250',
  '245, 213, 138',
];

const LIGHT_PALETTE = [
  '109, 74, 255',
  '37, 99, 235',
  '180, 130, 40',
  '148, 163, 184',
];

function createStars(width: number, height: number): Star[] {
  const area = width * height;
  const count = Math.min(180, Math.max(70, Math.floor(area / 9000)));
  const stars: Star[] = [];
  for (let i = 0; i < count; i++) {
    const paletteIndex = i % 11 === 0 ? 3 : i % 6 === 0 ? 1 : i % 4 === 0 ? 2 : 0;
    const isBright = Math.random() > 0.88;
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: isBright ? 1.2 + Math.random() * 0.75 : 0.45 + Math.random() * 0.7,
      alpha: isBright ? 0.58 + Math.random() * 0.3 : 0.18 + Math.random() * 0.38,
      twinkleSpeed: 0.45 + Math.random() * 0.85,
      twinkleOffset: Math.random() * Math.PI * 2,
      driftY: 0.01 + Math.random() * 0.028,
      paletteIndex,
    });
  }
  return stars;
}

interface StarfieldBackgroundProps {
  theme: ThemeMode;
}

export function StarfieldBackground({ theme }: StarfieldBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<ThemeMode>(theme);
  themeRef.current = theme;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = motionQuery.matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let stars = createStars(width, height);
    let animationFrameId = 0;
    let lastTime = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = createStars(width, height);
    };

    const drawFrame = (now: number, shouldAdvance: boolean) => {
      const delta = Math.min(now - lastTime, 64);
      lastTime = now;
      ctx.clearRect(0, 0, width, height);

      const isLight = themeRef.current === 'light';
      const palette = isLight ? LIGHT_PALETTE : DARK_PALETTE;
      const alphaScale = isLight ? 0.28 : 1;

      for (const star of stars) {
        if (shouldAdvance) {
          star.y -= star.driftY * delta * 0.2;
          if (star.y < -2) {
            star.y = height + 2;
            star.x = Math.random() * width;
          }
        }
        const twinkle = shouldAdvance
          ? 0.72 + Math.sin(now * 0.001 * star.twinkleSpeed + star.twinkleOffset) * 0.28
          : 0.9;
        const opacity = Math.min(1, star.alpha * twinkle * alphaScale);
        const rgb = palette[star.paletteIndex] ?? palette[0]!;

        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${opacity.toFixed(3)})`;
        ctx.fill();
      }
    };

    const loop = (now: number) => {
      drawFrame(now, true);
      animationFrameId = window.requestAnimationFrame(loop);
    };

    const handleMotionChange = (event: MediaQueryListEvent) => {
      prefersReducedMotion = event.matches;
      window.cancelAnimationFrame(animationFrameId);
      if (prefersReducedMotion) {
        drawFrame(performance.now(), false);
      } else {
        lastTime = performance.now();
        animationFrameId = window.requestAnimationFrame(loop);
      }
    };

    resize();
    if (prefersReducedMotion) {
      drawFrame(performance.now(), false);
    } else {
      animationFrameId = window.requestAnimationFrame(loop);
    }

    window.addEventListener('resize', resize, { passive: true });
    motionQuery.addEventListener('change', handleMotionChange);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
      motionQuery.removeEventListener('change', handleMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
