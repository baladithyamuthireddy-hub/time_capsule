import { Component, type ErrorInfo, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { addDaysToIsoDate } from '../../lib/astronomy';
import { formatIsoDateForDisplay } from '../../lib/dateValidation';
import type { SolarBodyId } from './data/planetMetadata';
import { getSolarSystemSnapshot } from './data/solarSystemAdapter';
import { PlanetInfoPanel } from './components/PlanetInfoPanel';
import { PLAYBACK_SPEEDS, SolarSystemControls } from './components/SolarSystemControls';
import { SolarSystemScene } from './components/SolarSystemScene';
import { WebGLFallback } from './components/WebGLFallback';

interface SolarErrorBoundaryProps {
  baseIsoDate: string;
  children: ReactNode;
}

interface SolarErrorBoundaryState {
  hasError: boolean;
}

class SolarErrorBoundary extends Component<SolarErrorBoundaryProps, SolarErrorBoundaryState> {
  state: SolarErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SolarErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('3D Solar System error:', error, info.componentStack);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <WebGLFallback
          baseIsoDate={this.props.baseIsoDate}
          reason="The 3D renderer encountered an error. Showing the 2D heliocentric Cosmic Replay fallback instead."
        />
      );
    }
    return this.props.children;
  }
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

const MIN_OFFSET = -180;
const MAX_OFFSET = 180;

interface SolarSystemExperienceProps {
  baseIsoDate: string;
}

export function SolarSystemExperience({ baseIsoDate }: SolarSystemExperienceProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [webglAvailable, setWebglAvailable] = useState<boolean>(() => detectWebGLSupport());
  const [isCompactDevice, setIsCompactDevice] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );

  const [selectedBody, setSelectedBody] = useState<SolarBodyId>('earth');
  const [focusSignal, setFocusSignal] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);
  const [dayOffset, setDayOffset] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedIndex, setSpeedIndex] = useState(1);

  const offsetFloatRef = useRef(0);

  useEffect(() => {
    const handleResize = () => setIsCompactDevice(window.innerWidth < 768);
    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Sync with parent selected date changes
  useEffect(() => {
    setDayOffset(0);
    offsetFloatRef.current = 0;
    setIsPlaying(false);
  }, [baseIsoDate]);

  useEffect(() => {
    if (!isPlaying) return;
    offsetFloatRef.current = dayOffset;
    const daysPerSec = PLAYBACK_SPEEDS[speedIndex]?.daysPerSec ?? 7;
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
  const snapshot = useMemo(() => getSolarSystemSnapshot(activeIsoDate), [activeIsoDate]);
  const selectedBodyState =
    snapshot.bodies.find((b) => b.id === selectedBody) ?? snapshot.bodies[0]!;

  const handleSelectBody = (id: SolarBodyId) => {
    setSelectedBody(id);
    setFocusSignal((prev) => prev + 1);
  };

  const handleResetCamera = () => {
    setResetSignal((prev) => prev + 1);
  };

  const handleResetAnimation = () => {
    setIsPlaying(false);
    offsetFloatRef.current = 0;
    setDayOffset(0);
  };

  const handleOffsetChange = (value: number) => {
    setIsPlaying(false);
    offsetFloatRef.current = value;
    setDayOffset(value);
  };

  const handleTogglePlay = () => {
    if (dayOffset >= MAX_OFFSET) {
      offsetFloatRef.current = MIN_OFFSET;
      setDayOffset(MIN_OFFSET);
    }
    setIsPlaying((prev) => !prev);
  };

  return (
    <section
      id="solar-system-explore"
      aria-labelledby="solar-3d-heading"
      className="tc-divider border-t px-5 py-20 sm:px-8 sm:py-24"
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="tc-accent-violet text-xs font-medium tracking-[0.18em] uppercase">
              Interactive 3D · Your Birthday Sky
            </p>
            <h2
              id="solar-3d-heading"
              className="tc-text-primary mt-1.5 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl"
            >
              EXPLORE YOUR SOLAR SYSTEM
            </h2>
            <p className="tc-text-muted mt-2 text-sm sm:text-base">
              Your journey doesn’t end at the Moon. Explore the worlds beyond.
            </p>
          </div>

          <div className="text-left sm:text-right">
            <p className="tc-accent-gold tabular-nums text-sm font-medium">
              {formatIsoDateForDisplay(activeIsoDate)}
            </p>
            <p className="tc-text-muted text-xs">
              Planet sizes &amp; distances adjusted for readability (not to scale)
            </p>
          </div>
        </div>

        {!webglAvailable ? (
          <WebGLFallback baseIsoDate={baseIsoDate} />
        ) : (
          <SolarErrorBoundary baseIsoDate={baseIsoDate}>
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#050914] shadow-[0_30px_90px_-30px_rgba(5,9,20,0.95)]">
              <div className="relative h-[420px] w-full sm:h-[520px] lg:h-[580px]">
                <SolarSystemScene
                  snapshot={snapshot}
                  selectedBody={selectedBody}
                  onSelectBody={handleSelectBody}
                  focusSignal={focusSignal}
                  resetSignal={resetSignal}
                  isCompactDevice={isCompactDevice}
                  reducedMotion={prefersReducedMotion}
                  onContextLost={() => setWebglAvailable(false)}
                />

                {/* Desktop floating inspector — quiet and tucked into top-right */}
                <div className="pointer-events-auto absolute right-4 top-4 hidden w-[272px] lg:block">
                  <PlanetInfoPanel body={selectedBodyState} activeIsoDate={activeIsoDate} />
                </div>

                {/* Subtle interaction hint */}
                <p className="pointer-events-none absolute bottom-3 left-4 rounded-full bg-[#050914]/65 px-3 py-1 text-[11px] text-[#9AA6C1] backdrop-blur-sm">
                  Drag to orbit · Scroll to zoom · Right-drag to pan · Click a planet
                </p>
              </div>

              {/* Mobile/Tablet inspector below canvas so nothing crowds the 3D scene */}
              <div className="border-t border-white/8 p-4 lg:hidden">
                <PlanetInfoPanel body={selectedBodyState} activeIsoDate={activeIsoDate} />
              </div>

              <SolarSystemControls
                selectedBody={selectedBody}
                onSelectBody={handleSelectBody}
                isPlaying={isPlaying}
                onTogglePlay={handleTogglePlay}
                speedIndex={speedIndex}
                onSpeedChange={setSpeedIndex}
                dayOffset={dayOffset}
                minOffset={MIN_OFFSET}
                maxOffset={MAX_OFFSET}
                onOffsetChange={handleOffsetChange}
                onResetAnimation={handleResetAnimation}
                onResetCamera={handleResetCamera}
                reducedMotion={prefersReducedMotion}
              />
            </div>
          </SolarErrorBoundary>
        )}

        <p className="tc-text-muted text-xs leading-relaxed">
          Each planet starts at its calculated position around the Sun on your birth date (powered
          by Astronomy Engine). Planet sizes and orbital spacing are adjusted so you can see and
          click every world clearly — they are not drawn to physical scale.
        </p>
      </div>
    </section>
  );
}

export default SolarSystemExperience;
