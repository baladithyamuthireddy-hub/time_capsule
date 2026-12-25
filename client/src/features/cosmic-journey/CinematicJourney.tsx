import { Component, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, FastForward, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { createAmbientSpaceAudio, type AmbientAudioController } from '../../lib/ambientAudio';
import type { MoonSnapshot } from '../../types/astronomy';
import { getSolarSystemSnapshot } from '../solar-system/data/solarSystemAdapter';
import { JourneyFallback } from './JourneyFallback';
import { JourneyScene, type JourneyStage } from './JourneyScene';

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function detectWebGL(): boolean {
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

interface CinematicJourneyProps {
  isoDate: string;
  dmyDate: string;
  moon: MoonSnapshot;
  replayKey: number;
  onFinish: () => void;
  onReplay: () => void;
}

const STAGE_COPY: Record<JourneyStage, { label: string; headline: string; sub: string }> = {
  1: {
    label: 'Scene 1 · Enter the Universe',
    headline: 'Stepping back in time…',
    sub: 'Returning to the solar system as it aligned on your birthday.',
  },
  2: {
    label: 'Scene 2 · The Solar System',
    headline: 'Every planet in its exact orbit',
    sub: 'Calculated planetary longitudes (sizes and distances illustrative, not to scale).',
  },
  3: {
    label: 'Scene 3 · Homeward',
    headline: 'Returning to Earth',
    sub: 'Where your story began beneath shifting clouds and sunlight.',
  },
  4: {
    label: 'Scene 4 · Lunar Reveal',
    headline: 'THIS WAS THE MOON ON YOUR BIRTHDAY.',
    sub: '',
  },
  5: {
    label: 'Scene 5 · Personal Discovery',
    headline: 'THIS WAS THE MOON ON YOUR BIRTHDAY.',
    sub: '',
  },
};

export function CinematicJourney({
  isoDate,
  dmyDate,
  moon,
  replayKey,
  onFinish,
  onReplay,
}: CinematicJourneyProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [stage, setStage] = useState<JourneyStage>(1);
  const [progress, setProgress] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(false); // Strictly MUTED by default
  const [contextLost, setContextLost] = useState(false);
  const [isCompactDevice, setIsCompactDevice] = useState(false);
  const [isMoonSettled, setIsMoonSettled] = useState(false);
  const audioRef = useRef<AmbientAudioController | null>(null);

  const webglAvailable = useMemo(() => detectWebGL(), []);
  const snapshot = useMemo(() => getSolarSystemSnapshot(isoDate), [isoDate]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const sync = () => setIsCompactDevice(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    audioRef.current = createAmbientSpaceAudio();
    return () => {
      audioRef.current?.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    audioRef.current?.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    setStage(1);
    setProgress(0);
    setIsMoonSettled(false);
    setContextLost(false);
  }, [replayKey, isoDate]);

  // Allow Escape key to skip straight to discovery results
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onFinish();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onFinish]);

  if (prefersReducedMotion || !webglAvailable || contextLost) {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto bg-[#040712]">
        <JourneyFallback
          dmyDate={dmyDate}
          moon={moon}
          reason={
            prefersReducedMotion
              ? 'Simplified lunar reveal shown because reduced motion is enabled.'
              : 'Interactive 3D view unavailable on this device — showing the exact calculated Moon phase.'
          }
          onContinue={onFinish}
          onReplay={onReplay}
        />
      </div>
    );
  }

  const copy = STAGE_COPY[stage];
  const isMoonReveal = stage >= 4;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Cinematic solar system journey for ${dmyDate}`}
      className="fixed inset-0 z-50 overflow-hidden bg-[#040712] text-[#F4F6FC]"
    >
      {/* Full-bleed 3D WebGL stage */}
      <WebGLErrorBoundary
        fallback={
          <JourneyFallback
            dmyDate={dmyDate}
            moon={moon}
            reason="3D rendering encountered an issue — showing the exact calculated Moon phase."
            onContinue={onFinish}
            onReplay={onReplay}
          />
        }
      >
        <JourneyScene
          snapshot={snapshot}
          isCompactDevice={isCompactDevice}
          reducedMotion={prefersReducedMotion}
          replayKey={replayKey}
          onStageChange={setStage}
          onProgress={setProgress}
          onComplete={() => setIsMoonSettled(true)}
          onContextLost={() => setContextLost(true)}
        />
      </WebGLErrorBoundary>

      {/* Top HUD: date badge, sound toggle (default muted), skip */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-4 sm:px-8 sm:py-5">
        <div className="pointer-events-auto flex items-center gap-3">
          <span
            className="tabular-nums rounded-full border border-white/20 bg-[#080B18]/70 px-3.5 py-1.5 text-xs font-medium backdrop-blur-md"
            style={{ color: '#F5D58A' }}
          >
            {dmyDate}
          </span>
          <span className="hidden text-xs tracking-wide text-white/65 sm:inline">{copy.label}</span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            aria-label={soundEnabled ? 'Mute ambient space sound' : 'Enable ambient space sound'}
            aria-pressed={soundEnabled}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/20 bg-[#080B18]/70 px-3.5 text-xs font-medium text-white/85 backdrop-blur-md transition-[background-color,border-color] hover:border-white/40 hover:bg-[#080B18]/90"
          >
            {soundEnabled ? (
              <Volume2 aria-hidden="true" className="h-3.5 w-3.5 text-[#F5D58A]" />
            ) : (
              <VolumeX aria-hidden="true" className="h-3.5 w-3.5 text-white/60" />
            )}
            <span className="hidden sm:inline">{soundEnabled ? 'Sound on' : 'Sound off'}</span>
          </button>

          <button
            type="button"
            onClick={onFinish}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 text-xs font-medium text-white backdrop-blur-md transition-[background-color] hover:bg-white/20"
          >
            <FastForward aria-hidden="true" className="h-3.5 w-3.5" />
            Skip
          </button>
        </div>
      </div>

      {/* Bottom narrative caption & Scene 4/5 Moon reveal CTA */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center px-5 pb-8 pt-16 text-center sm:pb-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-64 bg-gradient-to-t from-[#040712]/90 via-[#040712]/45 to-transparent"
        />

        <AnimatePresence mode="wait">
          <motion.div
            key={stage >= 4 ? 'moon-reveal' : stage}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="flex max-w-2xl flex-col items-center"
          >
            <h2
              className="text-balance font-[family-name:var(--font-display)] font-semibold tracking-[-0.02em] text-white"
              style={{
                fontSize: isMoonReveal ? 'clamp(1.5rem, 4vw, 2.5rem)' : 'clamp(1.25rem, 3vw, 1.85rem)',
                textShadow: '0 4px 28px rgba(0,0,0,0.75)',
              }}
            >
              {copy.headline}
            </h2>

            {isMoonReveal ? (
              <p className="mt-2.5 text-sm text-[#E2E8F0] sm:text-base">
                <strong className="font-semibold text-white">{moon.phaseName}</strong> ·{' '}
                <span className="tabular-nums">{moon.illuminationPercent.toFixed(1)}% illuminated</span> ·{' '}
                <span className="tabular-nums text-[#F5D58A]">{dmyDate}</span>
              </p>
            ) : (
              <p className="mt-2 max-w-lg text-xs text-white/75 sm:text-sm">{copy.sub}</p>
            )}

            {isMoonReveal ? (
              <div className="pointer-events-auto mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onFinish}
                  className="inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold shadow-[0_0_28px_rgba(245,213,138,0.3)] transition-[transform,opacity] hover:opacity-92 active:scale-[0.96]"
                  style={{ backgroundColor: '#F5D58A', color: '#080B18' }}
                >
                  <ArrowDown aria-hidden="true" className="h-4 w-4" />
                  {isMoonSettled ? 'Explore Your Solar System' : 'Continue to Solar System'}
                </button>
                <button
                  type="button"
                  onClick={onReplay}
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#080B18]/75 px-4 py-2.5 text-xs font-medium text-white backdrop-blur-md transition-[background-color] hover:bg-white/15"
                >
                  <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                  Replay
                </button>
              </div>
            ) : null}
          </motion.div>
        </AnimatePresence>

        {/* Minimal progress bar */}
        <div
          className="mt-6 h-[2px] w-full max-w-xs overflow-hidden rounded-full bg-white/15"
          aria-hidden="true"
        >
          <div
            className="h-full rounded-full transition-[width] duration-100 ease-linear"
            style={{
              width: `${Math.round(progress * 100)}%`,
              background: 'linear-gradient(90deg, #A78BFA, #60A5FA, #F5D58A)',
            }}
          />
        </div>
      </div>
    </div>
  );
}
