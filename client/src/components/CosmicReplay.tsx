import { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { addDaysToIsoDate, calculateOrbitalState } from '../lib/astronomy';
import { formatIsoDateForDisplay } from '../lib/dateValidation';
import type { PlanetId } from '../types/astronomy';
import { MoonPhaseVisual } from './MoonPhaseVisual';

interface CosmicReplayProps {
  baseIsoDate: string;
}

type SelectedBodyId = PlanetId | 'earth';

const SPEEDS = [
  { label: '1d/s', daysPerSec: 1 },
  { label: '7d/s', daysPerSec: 7 },
  { label: '30d/s', daysPerSec: 30 },
  { label: '90d/s', daysPerSec: 90 },
] as const;

const MIN_OFFSET = -180;
const MAX_OFFSET = 180;

const ORBIT_RADII: Record<SelectedBodyId, number> = {
  mercury: 48,
  venus: 72,
  earth: 98,
  mars: 124,
  jupiter: 158,
  saturn: 190,
  uranus: 218,
  neptune: 244,
};

const BODY_DOT_RADIUS: Record<SelectedBodyId, number> = {
  mercury: 4,
  venus: 5.5,
  earth: 6.2,
  mars: 4.8,
  jupiter: 9.2,
  saturn: 7.8,
  uranus: 6,
  neptune: 5.8,
};

const CX = 280;
const CY = 280;

function polarPoint(radius: number, eclipticLonDeg: number): { x: number; y: number } {
  // 0° (March Equinox direction) on the right, advancing counter-clockwise like standard top-down ecliptic view
  const rad = (eclipticLonDeg * Math.PI) / 180;
  return {
    x: CX + Math.cos(rad) * radius,
    y: CY - Math.sin(rad) * radius,
  };
}

export function CosmicReplay({ baseIsoDate }: CosmicReplayProps) {
  const prefersReducedMotion = useReducedMotion();
  const [dayOffset, setDayOffset] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedIndex, setSpeedIndex] = useState(1); // 7 days/sec default
  const [selectedBody, setSelectedBody] = useState<SelectedBodyId>('earth');

  const offsetFloatRef = useRef(0);

  // Reset scrubber when parent selected date changes
  useEffect(() => {
    setDayOffset(0);
    offsetFloatRef.current = 0;
    setIsPlaying(false);
  }, [baseIsoDate]);

  useEffect(() => {
    if (!isPlaying) return;
    offsetFloatRef.current = dayOffset;

    const daysPerSec = SPEEDS[speedIndex]?.daysPerSec ?? 7;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dtSec = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      offsetFloatRef.current += dtSec * daysPerSec;

      if (offsetFloatRef.current >= MAX_OFFSET) {
        offsetFloatRef.current = MAX_OFFSET;
        setDayOffset(MAX_OFFSET);
        setIsPlaying(false);
        return;
      }

      const rounded = Math.round(offsetFloatRef.current);
      setDayOffset((prev) => (prev === rounded ? prev : rounded));
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, speedIndex]);

  const activeIsoDate = useMemo(
    () => addDaysToIsoDate(baseIsoDate, dayOffset),
    [baseIsoDate, dayOffset],
  );

  const orbital = useMemo(() => calculateOrbitalState(activeIsoDate), [activeIsoDate]);

  const earthPoint = polarPoint(ORBIT_RADII.earth, orbital.earthHelioLonDeg);
  const moonAngleRad = ((orbital.earthHelioLonDeg + orbital.moonPhaseAngleDeg) * Math.PI) / 180;
  const moonPoint = {
    x: earthPoint.x + Math.cos(moonAngleRad) * 14,
    y: earthPoint.y - Math.sin(moonAngleRad) * 14,
  };

  const selectedPlanet =
    selectedBody === 'earth'
      ? null
      : (orbital.planets.find((p) => p.id === selectedBody) ?? null);

  const stepDays = (delta: number) => {
    setIsPlaying(false);
    setDayOffset((prev) => {
      const next = Math.max(MIN_OFFSET, Math.min(MAX_OFFSET, prev + delta));
      offsetFloatRef.current = next;
      return next;
    });
  };

  const togglePlay = () => {
    if (dayOffset >= MAX_OFFSET) {
      offsetFloatRef.current = MIN_OFFSET;
      setDayOffset(MIN_OFFSET);
    }
    setIsPlaying((prev) => !prev);
  };

  const offsetLabel =
    dayOffset === 0
      ? 'Selected date'
      : dayOffset > 0
        ? `+${dayOffset} day${dayOffset === 1 ? '' : 's'}`
        : `${dayOffset} day${dayOffset === -1 ? '' : 's'}`;

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0B1224]/65 p-5 backdrop-blur-md sm:p-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="text-xl font-semibold tracking-[-0.02em] text-[#F2F4FA] sm:text-2xl">
            Cosmic Replay
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#9AA6C1]">
            Illustrative heliocentric view · Orbit spacing and body sizes are not to scale · Not a
            sky map.
          </p>
        </div>

        <div className="text-left sm:text-right">
          <p className="tabular-nums text-sm font-medium text-[#D9B66C]">
            {formatIsoDateForDisplay(activeIsoDate)}
          </p>
          <p className="tabular-nums text-xs text-[#9AA6C1]">{offsetLabel} · 12:00 UTC</p>
        </div>
      </div>

      <div className="mt-7 grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
        {/* SVG Orbital Plane */}
        <div className="relative mx-auto w-full max-w-[520px]">
          <svg
            viewBox="0 0 560 560"
            role="img"
            aria-label={`Illustrative solar system positions for ${activeIsoDate}`}
            className="h-auto w-full select-none"
          >
            <defs>
              <radialGradient id="replay-sun-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFF5D6" stopOpacity="0.95" />
                <stop offset="28%" stopColor="#D9B66C" stopOpacity="0.5" />
                <stop offset="68%" stopColor="#8B6CFF" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#050914" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Reference 0° vernal equinox axis */}
            <line
              x1={CX}
              y1={CY}
              x2={CX + ORBIT_RADII.neptune + 18}
              y2={CY}
              stroke="rgba(217, 182, 108, 0.16)"
              strokeDasharray="3 5"
              strokeWidth="1"
            />
            <text
              x={CX + ORBIT_RADII.neptune + 22}
              y={CY + 4}
              fill="rgba(217, 182, 108, 0.65)"
              fontSize="10"
              fontFamily="Inter, sans-serif"
            >
              0°
            </text>

            {/* Orbital rings */}
            {(Object.entries(ORBIT_RADII) as [SelectedBodyId, number][]).map(([id, radius]) => (
              <circle
                key={`orbit-${id}`}
                cx={CX}
                cy={CY}
                r={radius}
                fill="none"
                stroke={
                  selectedBody === id
                    ? 'rgba(139, 108, 255, 0.48)'
                    : 'rgba(242, 244, 250, 0.08)'
                }
                strokeWidth={selectedBody === id ? 1.25 : 0.85}
              />
            ))}

            {/* Sun */}
            <circle cx={CX} cy={CY} r="44" fill="url(#replay-sun-glow)" />
            <circle cx={CX} cy={CY} r="14" fill="#F2D79B" />
            <circle cx={CX} cy={CY} r="9" fill="#FFF7E2" />

            {/* Earth + schematic Moon orbit */}
            <g
              role="button"
              tabIndex={0}
              aria-label={`Select Earth, heliocentric longitude ${orbital.earthHelioLonDeg.toFixed(1)} degrees`}
              onClick={() => setSelectedBody('earth')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedBody('earth');
                }
              }}
              className="cursor-pointer outline-none"
            >
              <circle
                cx={earthPoint.x}
                cy={earthPoint.y}
                r="14"
                fill="none"
                stroke="rgba(242, 244, 250, 0.22)"
                strokeWidth="0.75"
              />
              <circle
                cx={earthPoint.x}
                cy={earthPoint.y}
                r={selectedBody === 'earth' ? 11 : 9}
                fill="#4DA3FF"
                fillOpacity={selectedBody === 'earth' ? 0.24 : 0.12}
              />
              <circle
                cx={earthPoint.x}
                cy={earthPoint.y}
                r={BODY_DOT_RADIUS.earth}
                fill="#4DA3FF"
                stroke="#F2F4FA"
                strokeWidth={selectedBody === 'earth' ? 1.5 : 0.75}
              />
              <circle cx={moonPoint.x} cy={moonPoint.y} r="2.2" fill="#E8ECF5" />
              <text
                x={earthPoint.x}
                y={earthPoint.y - 19}
                textAnchor="middle"
                fill="#C7D0E4"
                fontSize="10"
                fontWeight="500"
              >
                Earth
              </text>
            </g>

            {/* Planets */}
            {orbital.planets.map((planet) => {
              const point = polarPoint(ORBIT_RADII[planet.id], planet.heliocentricLonDeg);
              const dotR = BODY_DOT_RADIUS[planet.id];
              const isSelected = selectedBody === planet.id;
              return (
                <g
                  key={planet.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Select ${planet.name}, heliocentric longitude ${planet.heliocentricLonDeg.toFixed(1)} degrees`}
                  onClick={() => setSelectedBody(planet.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedBody(planet.id);
                    }
                  }}
                  className="cursor-pointer outline-none"
                >
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={dotR + 7}
                    fill="transparent"
                  />
                  {isSelected ? (
                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={dotR + 5}
                      fill={planet.color}
                      fillOpacity="0.2"
                      stroke={planet.color}
                      strokeWidth="1"
                    />
                  ) : null}
                  {planet.id === 'saturn' ? (
                    <ellipse
                      cx={point.x}
                      cy={point.y}
                      rx={dotR + 6}
                      ry={dotR * 0.48}
                      transform={`rotate(-22 ${point.x} ${point.y})`}
                      fill="none"
                      stroke="#E3D2A2"
                      strokeOpacity="0.75"
                      strokeWidth="1.4"
                    />
                  ) : null}
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={dotR}
                    fill={planet.color}
                  />
                  <text
                    x={point.x}
                    y={point.y - dotR - 7}
                    textAnchor="middle"
                    fill={isSelected ? '#F2F4FA' : '#9AA6C1'}
                    fontSize="10"
                    fontWeight={isSelected ? '600' : '400'}
                  >
                    {planet.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Synchronized Replay Readout */}
        <div className="space-y-6">
          <div className="flex items-center gap-4 border-b border-white/8 pb-5">
            <MoonPhaseVisual
              phaseAngleDeg={orbital.moonPhaseAngleDeg}
              illuminationPercent={orbital.moonIlluminationPercent}
              phaseName={orbital.moonPhaseName}
              size={68}
              className="shrink-0"
            />
            <div>
              <p className="text-xs text-[#9AA6C1]">Moon at replay date</p>
              <p className="mt-0.5 text-base font-semibold text-[#F2F4FA]">
                {orbital.moonPhaseName}
              </p>
              <p className="tabular-nums text-xs text-[#C7D0E4]">
                {orbital.moonIlluminationPercent.toFixed(1)}% illuminated · phase{' '}
                {orbital.moonPhaseAngleDeg.toFixed(0)}°
              </p>
            </div>
          </div>

          {/* Focused body inspector */}
          <div>
            <p className="text-xs text-[#9AA6C1]">Selected body</p>
            {selectedBody === 'earth' ? (
              <div className="mt-2 space-y-2">
                <p className="text-lg font-semibold text-[#F2F4FA]">♁ Earth</p>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div>
                    <dt className="text-[#8793AF]">Ecliptic longitude</dt>
                    <dd className="tabular-nums mt-0.5 text-[#F2F4FA]">
                      {orbital.earthHelioLonDeg.toFixed(2)}°
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#8793AF]">Distance from Sun</dt>
                    <dd className="tabular-nums mt-0.5 text-[#F2F4FA]">
                      {orbital.earthHelioDistAu.toFixed(4)} AU
                    </dd>
                  </div>
                </dl>
                <p className="text-xs leading-relaxed text-[#9AA6C1]">
                  Click or focus any planet ring marker to inspect its calculated position for{' '}
                  {activeIsoDate}.
                </p>
              </div>
            ) : selectedPlanet ? (
              <div className="mt-2 space-y-2">
                <p className="text-lg font-semibold text-[#F2F4FA]">
                  <span style={{ color: selectedPlanet.color }}>{selectedPlanet.symbol}</span>{' '}
                  {selectedPlanet.name}
                </p>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div>
                    <dt className="text-[#8793AF]">Helio. longitude</dt>
                    <dd className="tabular-nums mt-0.5 text-[#F2F4FA]">
                      {selectedPlanet.heliocentricLonDeg.toFixed(2)}°
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#8793AF]">Sun / Earth dist.</dt>
                    <dd className="tabular-nums mt-0.5 text-[#F2F4FA]">
                      {selectedPlanet.helioDistanceAu.toFixed(2)} /{' '}
                      {selectedPlanet.geoDistanceAu.toFixed(2)} AU
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#8793AF]">Constellation</dt>
                    <dd className="mt-0.5 text-[#F2F4FA]">{selectedPlanet.constellationName}</dd>
                  </div>
                  <div>
                    <dt className="text-[#8793AF]">Apparent mag.</dt>
                    <dd className="tabular-nums mt-0.5 text-[#F2F4FA]">
                      {selectedPlanet.magnitude.toFixed(2)}
                    </dd>
                  </div>
                </dl>
                <p className="text-xs leading-relaxed text-[#9AA6C1]">
                  {selectedPlanet.visibilityEstimate}
                </p>
              </div>
            ) : null}
          </div>

          {/* Playback controls */}
          <div className="space-y-4 border-t border-white/8 pt-5">
            <div>
              <label htmlFor="replay-scrubber" className="mb-2 flex items-center justify-between text-xs text-[#9AA6C1]">
                <span>Timeline offset</span>
                <span className="tabular-nums text-[#C7D0E4]">
                  {MIN_OFFSET}d to +{MAX_OFFSET}d
                </span>
              </label>
              <input
                id="replay-scrubber"
                type="range"
                min={MIN_OFFSET}
                max={MAX_OFFSET}
                step={1}
                value={dayOffset}
                onChange={(e) => {
                  setIsPlaying(false);
                  const val = Number(e.target.value);
                  offsetFloatRef.current = val;
                  setDayOffset(val);
                }}
                className="h-2 w-full cursor-pointer appearance-none rounded-full bg-white/12 accent-[#8B6CFF]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={togglePlay}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#8B6CFF] px-4 text-xs font-semibold text-[#050914] transition-[background-color,transform] duration-150 ease-out hover:bg-[#9E84FF] active:scale-[0.96]"
              >
                {isPlaying ? (
                  <>
                    <Pause aria-hidden="true" className="h-3.5 w-3.5" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play aria-hidden="true" className="h-3.5 w-3.5" />
                    Play
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => stepDays(-7)}
                aria-label="Step back 7 days"
                className="inline-flex h-10 items-center gap-1 rounded-lg border border-white/12 px-2.5 text-xs text-[#C7D0E4] transition-[border-color,color,transform] duration-150 ease-out hover:border-white/25 hover:text-[#F2F4FA] active:scale-[0.96]"
              >
                <SkipBack aria-hidden="true" className="h-3.5 w-3.5" />
                7d
              </button>

              <button
                type="button"
                onClick={() => stepDays(7)}
                aria-label="Step forward 7 days"
                className="inline-flex h-10 items-center gap-1 rounded-lg border border-white/12 px-2.5 text-xs text-[#C7D0E4] transition-[border-color,color,transform] duration-150 ease-out hover:border-white/25 hover:text-[#F2F4FA] active:scale-[0.96]"
              >
                7d
                <SkipForward aria-hidden="true" className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  offsetFloatRef.current = 0;
                  setDayOffset(0);
                }}
                aria-label="Reset replay to selected date"
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/12 px-3 text-xs text-[#C7D0E4] transition-[border-color,color,transform] duration-150 ease-out hover:border-white/25 hover:text-[#F2F4FA] active:scale-[0.96]"
              >
                <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="mr-1 text-[#8793AF]">Speed:</span>
              {SPEEDS.map((speed, idx) => (
                <button
                  key={speed.label}
                  type="button"
                  onClick={() => setSpeedIndex(idx)}
                  aria-pressed={speedIndex === idx}
                  className={`tabular-nums rounded-md px-2.5 py-1 transition-[background-color,color,border-color] duration-150 ease-out ${
                    speedIndex === idx
                      ? 'border border-[#8B6CFF]/60 bg-[#8B6CFF]/18 text-[#F2F4FA]'
                      : 'border border-white/10 text-[#9AA6C1] hover:border-white/20 hover:text-[#F2F4FA]'
                  }`}
                >
                  {speed.label}
                </button>
              ))}
            </div>

            {prefersReducedMotion ? (
              <p className="text-[11px] text-[#8793AF]">
                Reduced motion is active—playback starts paused. Use the slider or step buttons to
                inspect any date manually.
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
