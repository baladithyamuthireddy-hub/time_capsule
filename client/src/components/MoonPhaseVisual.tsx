import { useId } from 'react';
import type { MoonPhaseName } from '../types/astronomy';

interface MoonPhaseVisualProps {
  phaseAngleDeg: number;
  illuminationPercent: number;
  phaseName: MoonPhaseName;
  size?: number;
  className?: string;
}

/**
 * Builds the SVG path for the illuminated portion of the Moon disc
 * using Northern Hemisphere orientation (right limb lit when waxing,
 * left limb lit when waning).
 */
function buildLitMoonPath(cx: number, cy: number, r: number, phaseAngleDeg: number): string {
  const norm = ((phaseAngleDeg % 360) + 360) % 360;
  if (norm < 0.5 || norm > 359.5) {
    return '';
  }
  if (Math.abs(norm - 180) < 0.5) {
    return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy + r} A ${r} ${r} 0 1 1 ${cx} ${cy - r} Z`;
  }

  const rad = (norm * Math.PI) / 180;
  const rx = Math.max(0.01, Math.abs(Math.cos(rad)) * r);
  const isWaxing = norm < 180;
  const isGibbous = norm > 90 && norm < 270;

  if (isWaxing) {
    // Outer right semicircle from top to bottom (sweep=1), inner terminator back to top
    const innerSweep = isGibbous ? 1 : 0;
    return [
      `M ${cx} ${cy - r}`,
      `A ${r} ${r} 0 0 1 ${cx} ${cy + r}`,
      `A ${rx.toFixed(2)} ${r} 0 0 ${innerSweep} ${cx} ${cy - r}`,
      'Z',
    ].join(' ');
  }

  // Waning: outer left semicircle from top to bottom (sweep=0), inner terminator back to top
  const innerSweep = isGibbous ? 0 : 1;
  return [
    `M ${cx} ${cy - r}`,
    `A ${r} ${r} 0 0 0 ${cx} ${cy + r}`,
    `A ${rx.toFixed(2)} ${r} 0 0 ${innerSweep} ${cx} ${cy - r}`,
    'Z',
  ].join(' ');
}

export function MoonPhaseVisual({
  phaseAngleDeg,
  illuminationPercent,
  phaseName,
  size = 180,
  className = '',
}: MoonPhaseVisualProps) {
  const uid = useId().replace(/:/g, '');
  const clipId = `moon-clip-${uid}`;
  const glowId = `moon-glow-${uid}`;
  const surfaceId = `moon-surface-${uid}`;
  const mariaBlurId = `moon-blur-${uid}`;
  const litPath = buildLitMoonPath(100, 100, 74, phaseAngleDeg);

  const label = `${phaseName}, ${illuminationPercent.toFixed(1)}% illuminated (Northern Hemisphere view)`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      role="img"
      aria-label={label}
      className={className}
    >
      <defs>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="52%" stopColor="#8B6CFF" stopOpacity="0.16" />
          <stop offset="76%" stopColor="#F2F4FA" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#050914" stopOpacity="0" />
        </radialGradient>

        <radialGradient id={surfaceId} cx="42%" cy="38%" r="68%">
          <stop offset="0%" stopColor="#F6F7FC" />
          <stop offset="68%" stopColor="#D8DCEB" />
          <stop offset="100%" stopColor="#A9B3CE" />
        </radialGradient>

        <clipPath id={clipId}>
          <circle cx="100" cy="100" r="74" />
        </clipPath>

        <filter id={mariaBlurId} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="5.5" />
        </filter>
      </defs>

      {/* Subtle atmospheric halo */}
      <circle cx="100" cy="100" r="98" fill={`url(#${glowId})`} />

      {/* Unlit lunar hemisphere (faint earthshine) */}
      <circle
        cx="100"
        cy="100"
        r="74"
        fill="#0D1528"
        stroke="rgba(242, 244, 250, 0.14)"
        strokeWidth="1"
      />

      {/* Subtle soft lunar maria texture clipped to disc */}
      <g clipPath={`url(#${clipId})`} filter={`url(#${mariaBlurId})`} opacity="0.16">
        <ellipse cx="82" cy="80" rx="26" ry="20" fill="#4B5878" />
        <ellipse cx="118" cy="96" rx="22" ry="18" fill="#3D4866" />
        <ellipse cx="96" cy="126" rx="28" ry="20" fill="#36405C" />
        <ellipse cx="66" cy="112" rx="16" ry="13" fill="#4E5B7D" />
      </g>

      {/* Mathematically computed illuminated region */}
      {litPath ? (
        <g clipPath={`url(#${clipId})`}>
          <path d={litPath} fill={`url(#${surfaceId})`} />
          {/* Gentle softened maria overlay on lit face */}
          <g filter={`url(#${mariaBlurId})`} fill="#7F8AA8" opacity="0.16">
            <ellipse cx="82" cy="80" rx="24" ry="18" />
            <ellipse cx="118" cy="96" rx="20" ry="15" />
            <ellipse cx="96" cy="126" rx="25" ry="18" />
            <ellipse cx="132" cy="74" rx="12" ry="10" />
          </g>
        </g>
      ) : null}

      {/* Fine limb rim */}
      <circle
        cx="100"
        cy="100"
        r="74"
        fill="none"
        stroke="rgba(217, 182, 108, 0.22)"
        strokeWidth="0.75"
      />
    </svg>
  );
}
