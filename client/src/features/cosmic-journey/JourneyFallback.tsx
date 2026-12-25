import { motion } from 'framer-motion';
import { ArrowDown, RotateCcw } from 'lucide-react';
import { MoonPhaseVisual } from '../../components/MoonPhaseVisual';
import type { MoonSnapshot } from '../../types/astronomy';

interface JourneyFallbackProps {
  dmyDate: string;
  moon: MoonSnapshot;
  reason?: string;
  onContinue: () => void;
  onReplay?: () => void;
}

export function JourneyFallback({
  dmyDate,
  moon,
  reason,
  onContinue,
  onReplay,
}: JourneyFallbackProps) {
  return (
    <div
      className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-5 py-16 text-center"
      style={{
        background:
          'radial-gradient(circle at 50% 42%, #191B3A 0%, #090D1F 54%, #040712 100%)',
        color: '#F4F6FC',
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex max-w-2xl flex-col items-center"
      >
        <p
          className="text-xs font-medium tracking-[0.22em] uppercase"
          style={{ color: '#F5D58A' }}
        >
          {dmyDate}
        </p>

        <div className="my-7">
          <MoonPhaseVisual
            phaseAngleDeg={moon.phaseAngleDeg}
            illuminationPercent={moon.illuminationPercent}
            phaseName={moon.phaseName}
            size={240}
          />
        </div>

        <h2 className="text-balance font-[family-name:var(--font-display)] text-2xl font-semibold tracking-[-0.02em] text-white sm:text-4xl">
          THIS WAS THE MOON ON YOUR BIRTHDAY.
        </h2>

        <p className="mt-3 text-base text-[#CBD5E1] sm:text-lg">
          {moon.phaseName} ·{' '}
          <strong className="tabular-nums font-semibold text-white">
            {moon.illuminationPercent.toFixed(1)}% illuminated
          </strong>
        </p>

        {reason ? (
          <p className="mt-3 max-w-md text-xs text-[#94A3B8]">{reason}</p>
        ) : null}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onContinue}
            className="inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold transition-[transform,opacity] hover:opacity-92 active:scale-[0.96]"
            style={{ backgroundColor: '#F5D58A', color: '#080B18' }}
          >
            <ArrowDown aria-hidden="true" className="h-4 w-4" />
            Explore Your Discovery
          </button>
          {onReplay ? (
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-medium text-white transition-[background-color] hover:bg-white/15"
            >
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              Replay
            </button>
          ) : null}
        </div>
      </motion.div>
    </div>
  );
}
