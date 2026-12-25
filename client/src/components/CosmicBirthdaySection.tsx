import { lazy, Suspense, useState } from 'react';
import { ExternalLink, Moon, Orbit, Play, Sunrise, Sunset } from 'lucide-react';
import { formatEventTime } from '../lib/location';
import type { AstronomyReport } from '../types/astronomy';
import type { AsyncSectionState, NasaResponse } from '../types/data';
import { MoonPhaseVisual } from './MoonPhaseVisual';

const SolarSystemExperience = lazy(() =>
  import('../features/solar-system/SolarSystemExperience').then((m) => ({
    default: m.SolarSystemExperience,
  })),
);

interface CosmicBirthdaySectionProps {
  dmyDate: string;
  report: AstronomyReport;
  nasaState: AsyncSectionState<NasaResponse>;
  onReplayJourney: () => void;
}

export function CosmicBirthdaySection({
  dmyDate,
  report,
  nasaState,
  onReplayJourney,
}: CosmicBirthdaySectionProps) {
  const [show3D, setShow3D] = useState(false);
  const { moon, solar, location, planets, events } = report;
  const resolvedTz = location.status === 'resolved' ? location.location.timeZone : null;

  const featuredPlanets = planets.filter((p) =>
    ['venus', 'mars', 'jupiter', 'saturn'].includes(p.id),
  );
  const featuredImage =
    nasaState.status === 'success'
      ? nasaState.data.apod?.mediaType === 'image' && nasaState.data.apod.url
        ? {
            title: nasaState.data.apod.title,
            url: nasaState.data.apod.url,
            caption: `NASA Astronomy Picture of the Day (${dmyDate})`,
            href: nasaState.data.apod.pageUrl,
            credit: nasaState.data.apod.copyright,
          }
        : nasaState.data.media[0]?.previewUrl
          ? {
              title: nasaState.data.media[0].title,
              url: nasaState.data.media[0].previewUrl,
              caption: `NASA archive imagery from ${report.isoDate.slice(0, 4)}`,
              href: nasaState.data.media[0].itemUrl,
              credit: nasaState.data.media[0].center,
            }
          : null
      : null;

  const exactEvent = events.find((e) => e.isExactDay);

  return (
    <section
      id="cosmic-birthday"
      aria-labelledby="cosmic-heading"
      className="tc-divider border-t px-5 py-20 sm:px-8 sm:py-24"
    >
      <div className="mx-auto max-w-5xl space-y-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="tc-accent-violet text-xs font-medium tracking-[0.16em] uppercase">
              Cosmic Birthday Highlights
            </p>
            <h2
              id="cosmic-heading"
              className="tc-text-primary mt-2 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl"
            >
              The sky on {dmyDate}
            </h2>
            <p className="tc-text-muted mt-2 text-sm leading-relaxed sm:text-base">
              Where the Moon, Sun, and planets stood on {dmyDate}.
            </p>
          </div>

          <button
            type="button"
            onClick={onReplayJourney}
            className="tc-text-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-[border-color,background-color,transform] duration-150 hover:border-[var(--accent-gold)] active:scale-[0.96]"
            style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-elevated)' }}
          >
            <Play aria-hidden="true" className="tc-accent-gold h-3.5 w-3.5" />
            Replay cosmic journey
          </button>
        </div>

        {/* Moon summary row */}
        <div className="grid gap-8 md:grid-cols-[auto_1fr] md:items-center md:gap-12">
          <div className="mx-auto md:mx-0">
            <MoonPhaseVisual
              phaseAngleDeg={moon.phaseAngleDeg}
              illuminationPercent={moon.illuminationPercent}
              phaseName={moon.phaseName}
              size={184}
            />
          </div>

          <div className="space-y-4">
            <div>
              <p className="tc-text-muted inline-flex items-center gap-1.5 text-xs">
                <Moon aria-hidden="true" className="tc-accent-violet h-3.5 w-3.5" />
                Lunar phase
              </p>
              <h3 className="tc-text-primary mt-1 text-3xl font-semibold tracking-[-0.02em]">
                {moon.phaseName}
              </h3>
              <p className="tc-text-secondary mt-2 max-w-xl text-sm leading-relaxed sm:text-base">
                How much of the Moon was illuminated:{' '}
                <strong className="tabular-nums font-semibold">
                  {moon.illuminationPercent.toFixed(1)}%
                </strong>{' '}
                · It was{' '}
                <strong className="tabular-nums font-semibold">
                  {moon.ageDays.toFixed(1)} days
                </strong>{' '}
                into its monthly cycle ({moon.isWaxing ? 'growing brighter' : 'growing dimmer'}).
              </p>
            </div>

            {solar ? (
              <div
                className="flex flex-wrap gap-x-8 gap-y-2.5 border-t pt-4 text-sm"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <span className="tc-text-secondary inline-flex items-center gap-2 tabular-nums">
                  <Sunrise aria-hidden="true" className="tc-accent-gold h-4 w-4" />
                  Sunrise:{' '}
                  <strong className="tc-text-primary font-medium">
                    {solar.sunriseIso
                      ? formatEventTime(solar.sunriseIso, resolvedTz)
                      : solar.polarState === 'polar-day'
                        ? 'Midnight sun'
                        : 'Polar night'}
                  </strong>
                </span>
                <span className="tc-text-secondary inline-flex items-center gap-2 tabular-nums">
                  <Sunset aria-hidden="true" className="tc-accent-violet h-4 w-4" />
                  Sunset:{' '}
                  <strong className="tc-text-primary font-medium">
                    {solar.sunsetIso
                      ? formatEventTime(solar.sunsetIso, resolvedTz)
                      : solar.polarState === 'polar-day'
                        ? 'Midnight sun'
                        : 'Polar night'}
                  </strong>
                </span>
                {solar.formattedDayLength ? (
                  <span className="tc-text-muted tabular-nums">
                    Daylight: {solar.formattedDayLength}
                  </span>
                ) : null}
              </div>
            ) : null}

            {exactEvent ? (
              <p className="tc-accent-gold text-sm font-medium">
                Special sky moment: {exactEvent.title} occurred on this exact UTC date.
              </p>
            ) : null}
          </div>
        </div>

        {/* Friendly planet highlights */}
        <div className="tc-divider border-t pt-9">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h3 className="tc-text-primary text-lg font-semibold">
                Where the planets were in their journey
              </h3>
              <p className="tc-text-muted mt-1 text-xs">
                Plain-language sky highlights for {dmyDate} (visibility notes are estimates).
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const target = document.getElementById('solar-system-explore');
                if (target) {
                  target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                } else {
                  setShow3D((v) => !v);
                }
              }}
              className="tc-cta inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-[background-color,transform] duration-150 ease-out active:scale-[0.96]"
            >
              <Orbit aria-hidden="true" className="h-3.5 w-3.5" />
              Explore Your Solar System
            </button>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featuredPlanets.map((planet) => (
              <div
                key={planet.id}
                className="border-l-2 pl-4"
                style={{ borderColor: planet.color }}
              >
                <p className="tc-text-primary text-sm font-semibold">
                  <span style={{ color: planet.color }} aria-hidden="true" className="mr-1.5">
                    {planet.symbol}
                  </span>
                  {planet.name}
                </p>
                <p className="tc-text-secondary mt-1 text-xs">
                  In <strong className="font-medium">{planet.constellationName}</strong>
                </p>
                <p className="tc-text-muted mt-1 text-xs leading-relaxed">
                  {planet.visibilityEstimate}
                </p>
              </div>
            ))}
          </div>
        </div>

        {show3D ? (
          <Suspense
            fallback={
              <p className="tc-text-muted py-12 text-center text-sm">
                Loading interactive 3D solar system…
              </p>
            }
          >
            <div className="-mx-2 overflow-hidden rounded-2xl">
              <SolarSystemExperience baseIsoDate={report.isoDate} />
            </div>
          </Suspense>
        ) : null}

        {featuredImage ? (
          <figure className="tc-surface grid gap-6 overflow-hidden rounded-2xl border p-4 sm:grid-cols-[1.05fr_0.95fr] sm:items-center sm:p-5">
            <img
              src={featuredImage.url}
              alt={featuredImage.title}
              loading="lazy"
              className="aspect-[16/10] w-full rounded-xl object-cover"
            />
            <figcaption className="space-y-2 px-1">
              <p className="tc-accent-blue text-xs font-medium">{featuredImage.caption}</p>
              <h4 className="tc-text-primary text-lg font-semibold leading-snug">
                {featuredImage.title}
              </h4>
              {featuredImage.credit ? (
                <p className="tc-text-muted text-xs">Credit: {featuredImage.credit}</p>
              ) : null}
              <a
                href={featuredImage.href}
                target="_blank"
                rel="noopener noreferrer"
                className="tc-text-secondary inline-flex items-center gap-1 pt-1 text-xs underline underline-offset-4 hover:text-[var(--text-primary)]"
              >
                View on NASA
                <ExternalLink aria-hidden="true" className="h-3 w-3" />
              </a>
            </figcaption>
          </figure>
        ) : null}
      </div>
    </section>
  );
}
