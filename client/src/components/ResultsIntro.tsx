import { motion, useReducedMotion } from 'framer-motion';
import { Calendar, MapPin, Play, RotateCcw } from 'lucide-react';
import { MoonPhaseVisual } from './MoonPhaseVisual';
import type { AstronomyReport, ResolvedLocation } from '../types/astronomy';
import type { ValidatedMoment } from '../types/capsule';

interface ResultsIntroProps {
  moment: ValidatedMoment;
  resolvedLocation: ResolvedLocation | null;
  report: AstronomyReport | null;
  onReplayJourney: () => void;
  onReset: () => void;
}

export function ResultsIntro({
  moment,
  resolvedLocation,
  report,
  onReplayJourney,
  onReset,
}: ResultsIntroProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      id="moon-reveal"
      aria-labelledby="results-intro-heading"
      className="tc-divider border-t px-5 py-16 sm:px-8 sm:py-24"
    >
      <motion.div
        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
        animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-5xl"
      >
        <div className="grid gap-10 md:grid-cols-[auto_1fr] md:items-center md:gap-14">
          {report ? (
            <div className="mx-auto md:mx-0">
              <MoonPhaseVisual
                phaseAngleDeg={report.moon.phaseAngleDeg}
                illuminationPercent={report.moon.illuminationPercent}
                phaseName={report.moon.phaseName}
                size={210}
              />
            </div>
          ) : null}

          <div className="space-y-4 text-center md:text-left">
            <div className="tc-text-muted flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs md:justify-start">
              <span className="tabular-nums inline-flex items-center gap-1.5 font-medium tc-accent-gold">
                <Calendar aria-hidden="true" className="h-3.5 w-3.5" />
                {moment.dmyDate}
              </span>
              {resolvedLocation ? (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin aria-hidden="true" className="tc-accent-blue h-3.5 w-3.5" />
                  {resolvedLocation.label}
                </span>
              ) : moment.location ? (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin aria-hidden="true" className="tc-text-muted h-3.5 w-3.5" />
                  {moment.location}
                </span>
              ) : null}
            </div>

            <h2
              id="results-intro-heading"
              className="tc-text-primary text-balance text-3xl font-semibold tracking-[-0.03em] sm:text-4xl lg:text-[2.75rem] lg:leading-[1.08]"
            >
              {report
                ? 'THIS WAS THE MOON ON YOUR BIRTHDAY.'
                : `Your Time Capsule — ${moment.dmyDate}`}
            </h2>

            {report ? (
              <p className="tc-text-secondary text-base sm:text-lg">
                <strong className="tc-text-primary font-semibold">{report.moon.phaseName}</strong> ·{' '}
                How much of the Moon was illuminated:{' '}
                <span className="tabular-nums font-medium">
                  {report.moon.illuminationPercent.toFixed(1)}%
                </span>{' '}
                · {moment.formattedDate}
              </p>
            ) : (
              <p className="tc-text-secondary text-base">{moment.formattedDate}</p>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2 md:justify-start">
              {report ? (
                <button
                  type="button"
                  onClick={onReplayJourney}
                  className="tc-cta inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition-[transform,opacity] active:scale-[0.96]"
                >
                  <Play aria-hidden="true" className="h-3.5 w-3.5" />
                  Replay Cosmic Journey
                </button>
              ) : null}
              <button
                type="button"
                onClick={onReset}
                className="tc-text-primary inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-medium transition-[border-color,background-color] hover:border-[var(--border-strong)]"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-elevated)',
                }}
              >
                <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                Try another date
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
