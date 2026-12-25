import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { CalendarClock, Clock, HeartPulse, Info, Orbit, Wind } from 'lucide-react';
import { calculateLifeStats } from '../lib/lifeStats';

interface LifeInNumbersSectionProps {
  isoDate: string;
  dmyDate: string;
}

function useAnimatedNumber(target: number, active: boolean, reducedMotion: boolean): number {
  const [value, setValue] = useState(reducedMotion ? target : 0);

  useEffect(() => {
    if (!active) return;
    if (reducedMotion) {
      setValue(target);
      return;
    }

    const durationMs = 1200;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 4);
      setValue(Math.round(target * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, active, reducedMotion]);

  return value;
}

function InfoTooltipButton({ label, tooltip }: { label: string; tooltip: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        aria-label={`Assumption for ${label}`}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="tc-text-muted rounded-full p-1 hover:text-[var(--text-primary)]"
      >
        <Info aria-hidden="true" className="h-3.5 w-3.5" />
      </button>
      {open ? (
        <div
          role="tooltip"
          className="tc-surface absolute right-0 top-full z-20 mt-2 w-60 rounded-xl border p-3 text-[11px] leading-relaxed shadow-xl backdrop-blur-md"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-secondary)',
          }}
        >
          {tooltip}
        </div>
      ) : null}
    </div>
  );
}

/** Simple ECG heartbeat pulse waveform visualization */
function HeartbeatWaveform({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <div className="relative h-14 w-full overflow-hidden rounded-xl border px-2 py-2" style={{ borderColor: 'rgba(245, 132, 123, 0.25)', backgroundColor: 'rgba(245, 132, 123, 0.05)' }} aria-hidden="true">
      <svg viewBox="0 0 360 56" className="h-full w-full" preserveAspectRatio="none">
        <path
          d="M0 30 L50 30 L62 30 L72 18 L82 40 L92 30 L125 30 L138 30 L146 6 L156 50 L166 22 L176 30 L215 30 L228 30 L238 18 L248 40 L258 30 L292 30 L304 30 L314 8 L324 48 L334 24 L344 30 L360 30"
          fill="none"
          stroke="rgba(245, 132, 123, 0.28)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <motion.path
          d="M0 30 L50 30 L62 30 L72 18 L82 40 L92 30 L125 30 L138 30 L146 6 L156 50 L166 22 L176 30 L215 30 L228 30 L238 18 L248 40 L258 30 L292 30 L304 30 L314 8 L324 48 L334 24 L344 30 L360 30"
          fill="none"
          stroke="#F5847B"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={reducedMotion ? false : { pathLength: 0.25, pathOffset: 0 }}
          animate={reducedMotion ? { pathLength: 1 } : { pathOffset: [0, 1] }}
          transition={
            reducedMotion
              ? undefined
              : { duration: 2.2, ease: 'linear', repeat: Infinity }
          }
        />
      </svg>
    </div>
  );
}

/** Gentle expanding/contracting concentric breathing rings visualization */
function BreathingVisual({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <div
      className="relative flex h-14 w-full items-center justify-center overflow-hidden rounded-xl border"
      style={{
        borderColor: 'rgba(96, 165, 250, 0.25)',
        backgroundColor: 'rgba(96, 165, 250, 0.05)',
      }}
      aria-hidden="true"
    >
      {[0, 1, 2].map((ring) => (
        <motion.span
          key={ring}
          className="absolute rounded-full border"
          style={{
            width: 28 + ring * 18,
            height: 28 + ring * 18,
            borderColor: `rgba(96, 165, 250, ${0.55 - ring * 0.14})`,
          }}
          animate={
            reducedMotion
              ? undefined
              : {
                  scale: [0.85, 1.28, 0.85],
                  opacity: [0.45, 0.9, 0.45],
                }
          }
          transition={
            reducedMotion
              ? undefined
              : {
                  duration: 3.8,
                  delay: ring * 0.22,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }
          }
        />
      ))}
      <motion.span
        className="h-3.5 w-3.5 rounded-full"
        style={{ backgroundColor: '#60A5FA', boxShadow: '0 0 18px rgba(96,165,250,0.65)' }}
        animate={reducedMotion ? undefined : { scale: [0.9, 1.35, 0.9] }}
        transition={reducedMotion ? undefined : { duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
      />
      {/* Subtle drifting airflow dots */}
      {!reducedMotion ? (
        <>
          <motion.span
            className="absolute left-6 h-1.5 w-1.5 rounded-full bg-[#60A5FA]/60"
            animate={{ x: [0, 32, 0], opacity: [0.2, 0.8, 0.2] }}
            transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.span
            className="absolute right-6 h-1.5 w-1.5 rounded-full bg-[#60A5FA]/60"
            animate={{ x: [0, -32, 0], opacity: [0.2, 0.8, 0.2] }}
            transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
          />
        </>
      ) : null}
    </div>
  );
}

export function LifeInNumbersSection({ isoDate, dmyDate }: LifeInNumbersSectionProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const sectionRef = useRef<HTMLElement | null>(null);
  const inView = useInView(sectionRef, { once: true, amount: 'some' });

  const stats = useMemo(() => calculateLifeStats(isoDate), [isoDate]);

  const animatedHeartbeats = useAnimatedNumber(
    stats.estimatedHeartbeats,
    inView,
    prefersReducedMotion,
  );
  const animatedBreaths = useAnimatedNumber(stats.estimatedBreaths, inView, prefersReducedMotion);
  const animatedDays = useAnimatedNumber(stats.totalDays, inView, prefersReducedMotion);
  const animatedHours = useAnimatedNumber(stats.totalHours, inView, prefersReducedMotion);
  const animatedOrbits = useAnimatedNumber(stats.earthOrbits, inView, prefersReducedMotion);

  const timeLivedLabel = `${stats.years}y · ${stats.months}m · ${stats.days}d`;

  return (
    <section
      ref={sectionRef}
      id="life-in-numbers"
      aria-labelledby="life-numbers-heading"
      className="tc-divider border-t px-5 py-20 sm:px-8 sm:py-24"
    >
      <div className="mx-auto max-w-5xl space-y-10">
        <div className="max-w-2xl">
          <p className="tc-accent-gold text-xs font-medium tracking-[0.18em] uppercase">
            Since {dmyDate}
          </p>
          <h2
            id="life-numbers-heading"
            className="tc-text-primary mt-2 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl"
          >
            YOUR LIFE IN NUMBERS
          </h2>
          <p className="tc-text-muted mt-3 text-sm leading-relaxed sm:text-base">
            Every moment adds up to an extraordinary journey. Heartbeats and breaths below are
            friendly estimates — not personal medical measurements.
          </p>
        </div>

        {/* Two signature visual hero cards: Heartbeats & Breaths */}
        <div className="grid gap-6 md:grid-cols-2">
          <article
            className="tc-surface flex flex-col justify-between gap-5 rounded-2xl border p-6"
            style={{ borderColor: 'rgba(245, 132, 123, 0.32)' }}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <motion.span
                  animate={prefersReducedMotion ? undefined : { scale: [1, 1.16, 1] }}
                  transition={
                    prefersReducedMotion
                      ? undefined
                      : { duration: 0.9, repeat: Infinity, ease: 'easeInOut' }
                  }
                  className="flex h-10 w-10 items-center justify-center rounded-xl"
                  style={{ backgroundColor: 'rgba(245, 132, 123, 0.14)' }}
                >
                  <HeartPulse aria-hidden="true" className="h-5 w-5" style={{ color: '#F5847B' }} />
                </motion.span>
                <div>
                  <p className="tc-text-primary text-sm font-semibold">Estimated heartbeats</p>
                  <p className="tc-text-muted text-xs">Lifetime estimate</p>
                </div>
              </div>
              <InfoTooltipButton
                label="Estimated heartbeats"
                tooltip={`Calculated from minutes elapsed since ${dmyDate} (UTC) multiplied by an assumed average of ${stats.assumptions.heartRateBpm} heartbeats per minute. This is a general estimate, not a medical reading.`}
              />
            </div>

            <p className="tc-text-primary tabular-nums break-words font-[family-name:var(--font-display)] text-[clamp(1.75rem,5vw,2.6rem)] font-bold leading-none tracking-[-0.03em]">
              {animatedHeartbeats.toLocaleString('en-US')}
            </p>

            <HeartbeatWaveform reducedMotion={prefersReducedMotion} />

            <p className="tc-text-muted text-xs leading-relaxed">
              Based on an assumed average of {stats.assumptions.heartRateBpm} heartbeats per minute.
            </p>
          </article>

          <article
            className="tc-surface flex flex-col justify-between gap-5 rounded-2xl border p-6"
            style={{ borderColor: 'rgba(96, 165, 250, 0.32)' }}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-xl"
                  style={{ backgroundColor: 'rgba(96, 165, 250, 0.14)' }}
                >
                  <Wind aria-hidden="true" className="tc-accent-blue h-5 w-5" />
                </span>
                <div>
                  <p className="tc-text-primary text-sm font-semibold">Estimated breaths</p>
                  <p className="tc-text-muted text-xs">Lifetime estimate</p>
                </div>
              </div>
              <InfoTooltipButton
                label="Estimated breaths"
                tooltip={`Calculated from minutes elapsed since ${dmyDate} (UTC) multiplied by an assumed average of ${stats.assumptions.breathRatePerMin} breaths per minute. Individual rates vary by age and activity.`}
              />
            </div>

            <p className="tc-text-primary tabular-nums break-words font-[family-name:var(--font-display)] text-[clamp(1.75rem,5vw,2.6rem)] font-bold leading-none tracking-[-0.03em]">
              {animatedBreaths.toLocaleString('en-US')}
            </p>

            <BreathingVisual reducedMotion={prefersReducedMotion} />

            <p className="tc-text-muted text-xs leading-relaxed">
              Based on an assumed average of {stats.assumptions.breathRatePerMin} breaths per
              minute.
            </p>
          </article>
        </div>

        {/* Compact 4-stat grid for elapsed calendar time */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="tc-surface rounded-2xl border p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="tc-text-muted inline-flex items-center gap-1.5 text-xs font-medium">
                <CalendarClock aria-hidden="true" className="tc-accent-violet h-3.5 w-3.5" />
                Time lived
              </p>
              <InfoTooltipButton
                label="Time lived"
                tooltip="Calendar-accurate years, months, and days since your birth date, accounting for leap years."
              />
            </div>
            <p className="tc-text-primary tabular-nums mt-2.5 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-[-0.03em]">
              {timeLivedLabel}
            </p>
            <p className="tc-text-muted mt-1 text-xs">
              {stats.nextBirthdayInDays === 0
                ? 'Happy birthday today!'
                : `Next birthday in ${stats.nextBirthdayInDays} day${stats.nextBirthdayInDays === 1 ? '' : 's'}`}
            </p>
          </div>

          <div className="tc-surface rounded-2xl border p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="tc-text-muted inline-flex items-center gap-1.5 text-xs font-medium">
                <Clock aria-hidden="true" className="tc-accent-gold h-3.5 w-3.5" />
                Total days
              </p>
              <InfoTooltipButton
                label="Total days"
                tooltip={`Exact whole days elapsed from ${dmyDate} to today (UTC).`}
              />
            </div>
            <p className="tc-text-primary tabular-nums mt-2.5 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-[-0.03em]">
              {animatedDays.toLocaleString('en-US')}
            </p>
            <p className="tc-text-muted mt-1 text-xs">
              {stats.totalWeeks.toLocaleString('en-US')} full weeks on Earth
            </p>
          </div>

          <div className="tc-surface rounded-2xl border p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="tc-text-muted inline-flex items-center gap-1.5 text-xs font-medium">
                <Clock aria-hidden="true" className="h-3.5 w-3.5" style={{ color: '#5CD6A9' }} />
                Total hours
              </p>
              <InfoTooltipButton
                label="Total hours"
                tooltip="Whole days × 24 plus current UTC hour (birth time of day is not collected)."
              />
            </div>
            <p className="tc-text-primary tabular-nums mt-2.5 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-[-0.03em]">
              {animatedHours.toLocaleString('en-US')}
            </p>
            <p className="tc-text-muted mt-1 text-xs">
              ~{stats.totalMinutes.toLocaleString('en-US')} minutes lived
            </p>
          </div>

          <div className="tc-surface rounded-2xl border p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="tc-text-muted inline-flex items-center gap-1.5 text-xs font-medium">
                <Orbit aria-hidden="true" className="h-3.5 w-3.5" style={{ color: '#818CF8' }} />
                Earth orbits
              </p>
              <InfoTooltipButton
                label="Earth orbits"
                tooltip="Earth makes one full trip around the Sun roughly every 365.24 days."
              />
            </div>
            <p className="tc-text-primary tabular-nums mt-2.5 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-[-0.03em]">
              {animatedOrbits.toLocaleString('en-US')}
            </p>
            <p className="tc-text-muted mt-1 text-xs">Completed trips around the Sun</p>
          </div>
        </div>
      </div>
    </section>
  );
}
