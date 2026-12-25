import { motion, useReducedMotion } from 'framer-motion';
import { CalendarClock, MapPin, Moon, Sparkles, Sun, Sunrise, Sunset } from 'lucide-react';
import { CITY_PRESETS, formatEventTime, formatUtcDateTime, formatUtcShortDate } from '../lib/location';
import type { AstronomyReport } from '../types/astronomy';
import { CosmicReplay } from './CosmicReplay';
import { MoonPhaseVisual } from './MoonPhaseVisual';

interface AstronomySectionProps {
  report: AstronomyReport;
  onSelectPresetLocation: (label: string) => void;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export function AstronomySection({ report, onSelectPresetLocation }: AstronomySectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const { moon, solar, location, planets, events } = report;
  const resolvedTz = location.status === 'resolved' ? location.location.timeZone : null;
  const tzLabel = resolvedTz ?? 'UTC';

  return (
    <motion.section
      id="astronomy"
      aria-labelledby="astronomy-heading"
      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
      animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: EASE_OUT }}
      className="border-t border-white/8 px-5 py-20 sm:px-8 sm:py-24"
    >
      <div className="mx-auto max-w-6xl space-y-16">
        {/* Section header */}
        <div className="flex flex-col gap-4 border-b border-white/8 pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="tabular-nums text-xs font-medium text-[#D9B66C]">
              Calculated ephemeris · {report.isoDate} (12:00 UTC reference)
            </p>
            <h2
              id="astronomy-heading"
              className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-[#F2F4FA] sm:text-4xl"
            >
              Sky &amp; Solar System
            </h2>
          </div>

          <div className="flex items-center gap-2 text-sm text-[#C7D0E4]">
            <MapPin aria-hidden="true" className="h-4 w-4 text-[#4DA3FF]" />
            {location.status === 'resolved' ? (
              <span>
                {location.location.label}
                <span className="ml-2 text-xs text-[#9AA6C1]">({tzLabel})</span>
              </span>
            ) : (
              <span className="text-[#9AA6C1]">No location resolved yet</span>
            )}
          </div>
        </div>

        {/* Location prompt when empty or unrecognized */}
        {location.status !== 'resolved' ? (
          <div className="rounded-xl border border-[#4DA3FF]/25 bg-[#0B1224]/70 p-4 text-sm">
            <p className="text-[#C7D0E4]">
              {location.status === 'unrecognized'
                ? location.message
                : 'Add coordinates (e.g. 19.07, 72.87) or choose a preset city to compute local sunrise, sunset, day length, moonrise, and moonset.'}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {CITY_PRESETS.slice(0, 6).map((city) => (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => onSelectPresetLocation(city.label)}
                  className="rounded-full border border-white/12 bg-[#050914]/70 px-3 py-1 text-xs text-[#C7D0E4] transition-[border-color,color,transform] duration-150 ease-out hover:border-[#4DA3FF]/60 hover:text-[#F2F4FA] active:scale-[0.96]"
                >
                  {city.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {/* Moon & Solar Day band */}
        <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          {/* Lunar telemetry */}
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
            <div className="mx-auto shrink-0 sm:mx-0">
              <MoonPhaseVisual
                phaseAngleDeg={moon.phaseAngleDeg}
                illuminationPercent={moon.illuminationPercent}
                phaseName={moon.phaseName}
                size={188}
              />
            </div>

            <div className="flex-1 space-y-5">
              <div>
                <p className="inline-flex items-center gap-1.5 text-xs text-[#9AA6C1]">
                  <Moon aria-hidden="true" className="h-3.5 w-3.5 text-[#8B6CFF]" />
                  Lunar phase (12:00 UTC)
                </p>
                <h3 className="mt-1 text-2xl font-semibold tracking-[-0.02em] text-[#F2F4FA]">
                  {moon.phaseName}
                </h3>
              </div>

              <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
                <div>
                  <dt className="text-xs text-[#8793AF]">Illumination</dt>
                  <dd className="tabular-nums mt-0.5 font-medium text-[#F2F4FA]">
                    {moon.illuminationPercent.toFixed(1)}%
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#8793AF]">Moon age</dt>
                  <dd className="tabular-nums mt-0.5 font-medium text-[#F2F4FA]">
                    {moon.ageDays.toFixed(1)} days
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#8793AF]">Distance</dt>
                  <dd className="tabular-nums mt-0.5 font-medium text-[#F2F4FA]">
                    {Math.round(moon.distanceKm).toLocaleString('en-US')} km
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#8793AF]">Phase angle</dt>
                  <dd className="tabular-nums mt-0.5 font-medium text-[#F2F4FA]">
                    {moon.phaseAngleDeg.toFixed(1)}° ({moon.isWaxing ? 'waxing' : 'waning'})
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#8793AF]">Next Full Moon</dt>
                  <dd className="tabular-nums mt-0.5 text-[#C7D0E4]">
                    {moon.nextFullMoonIso ? formatUtcShortDate(moon.nextFullMoonIso) : '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#8793AF]">Next New Moon</dt>
                  <dd className="tabular-nums mt-0.5 text-[#C7D0E4]">
                    {moon.nextNewMoonIso ? formatUtcShortDate(moon.nextNewMoonIso) : '—'}
                  </dd>
                </div>
              </dl>

              {location.status === 'resolved' ? (
                <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-white/8 pt-4 text-xs text-[#9AA6C1]">
                  <span className="tabular-nums">
                    Moonrise:{' '}
                    <strong className="font-medium text-[#F2F4FA]">
                      {moon.moonriseIso ? formatEventTime(moon.moonriseIso, resolvedTz) : 'None this date'}
                    </strong>
                  </span>
                  <span className="tabular-nums">
                    Moonset:{' '}
                    <strong className="font-medium text-[#F2F4FA]">
                      {moon.moonsetIso ? formatEventTime(moon.moonsetIso, resolvedTz) : 'None this date'}
                    </strong>
                  </span>
                </div>
              ) : null}
            </div>
          </div>

          {/* Solar / Daylight */}
          <div className="flex flex-col justify-between border-t border-white/8 pt-8 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs text-[#9AA6C1]">
                <Sun aria-hidden="true" className="h-3.5 w-3.5 text-[#D9B66C]" />
                Daylight &amp; solar times
              </p>

              {solar ? (
                <>
                  <p className="tabular-nums mt-2 text-3xl font-semibold tracking-[-0.03em] text-[#F2F4FA]">
                    {solar.formattedDayLength ?? '—'}
                  </p>
                  <p className="mt-1 text-xs text-[#9AA6C1]">
                    {solar.polarState === 'polar-day'
                      ? 'Midnight sun — Sun stays above the horizon.'
                      : solar.polarState === 'polar-night'
                        ? 'Polar night — Sun stays below the horizon.'
                        : `Approximate daylight duration (${solar.displayTimeZone})`}
                  </p>

                  <dl className="mt-6 divide-y divide-white/8 border-y border-white/8 text-sm">
                    <div className="flex items-center justify-between py-3.5">
                      <dt className="inline-flex items-center gap-2 text-[#9AA6C1]">
                        <Sunrise aria-hidden="true" className="h-4 w-4 text-[#D9B66C]" />
                        Sunrise
                      </dt>
                      <dd className="tabular-nums font-medium text-[#F2F4FA]">
                        {solar.sunriseIso
                          ? formatEventTime(solar.sunriseIso, resolvedTz)
                          : solar.polarState === 'polar-day'
                            ? 'Above horizon all day'
                            : solar.polarState === 'polar-night'
                              ? 'Below horizon all day'
                              : 'None this date'}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-3.5">
                      <dt className="inline-flex items-center gap-2 text-[#9AA6C1]">
                        <Sunset aria-hidden="true" className="h-4 w-4 text-[#8B6CFF]" />
                        Sunset
                      </dt>
                      <dd className="tabular-nums font-medium text-[#F2F4FA]">
                        {solar.sunsetIso
                          ? formatEventTime(solar.sunsetIso, resolvedTz)
                          : solar.polarState === 'polar-day'
                            ? 'Above horizon all day'
                            : solar.polarState === 'polar-night'
                              ? 'Below horizon all day'
                              : 'None this date'}
                      </dd>
                    </div>
                  </dl>
                </>
              ) : (
                <div className="mt-4 rounded-xl border border-white/8 bg-[#0B1224]/50 p-5 text-sm leading-relaxed text-[#9AA6C1]">
                  Sunrise, sunset, day length, moonrise, and moonset require a geographic observer
                  location. Select a preset city above or enter latitude and longitude coordinates.
                </div>
              )}
            </div>

            <p className="mt-6 text-[11px] leading-relaxed text-[#6E7A96]">
              Times account for standard atmospheric refraction at sea level. Actual local
              horizon obstructions and elevation can shift rise/set by several minutes.
            </p>
          </div>
        </div>

        {/* Cosmic Replay v1 */}
        <CosmicReplay baseIsoDate={report.isoDate} />

        {/* Planetary Positions */}
        <div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h3 className="text-2xl font-semibold tracking-[-0.02em] text-[#F2F4FA]">
                Planetary Positions
              </h3>
              <p className="mt-1 text-sm text-[#9AA6C1]">
                Calculated heliocentric longitudes and geocentric distances at 12:00 UTC. Visibility
                notes are estimates based on elongation and magnitude.
              </p>
            </div>
            <span className="text-xs text-[#D9B66C]">Visibility: estimates only</span>
          </div>

          <div className="mt-6 overflow-x-auto border-y border-white/8">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-white/8 text-xs font-medium text-[#8793AF]">
                  <th className="py-3 pr-4">Planet</th>
                  <th className="py-3 px-4">Helio. Lon.</th>
                  <th className="py-3 px-4">Dist. (Sun)</th>
                  <th className="py-3 px-4">Dist. (Earth)</th>
                  <th className="py-3 px-4">Mag.</th>
                  <th className="py-3 px-4">Constellation</th>
                  <th className="py-3 pl-4">Visibility (Estimate)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {planets.map((planet) => (
                  <tr
                    key={planet.id}
                    className="transition-colors duration-150 ease-out hover:bg-white/[0.02]"
                  >
                    <td className="py-3.5 pr-4 font-medium text-[#F2F4FA]">
                      <span
                        className="mr-2 inline-block w-4 text-center"
                        style={{ color: planet.color }}
                        aria-hidden="true"
                      >
                        {planet.symbol}
                      </span>
                      {planet.name}
                    </td>
                    <td className="tabular-nums py-3.5 px-4 text-[#C7D0E4]">
                      {planet.heliocentricLonDeg.toFixed(1)}°
                    </td>
                    <td className="tabular-nums py-3.5 px-4 text-[#C7D0E4]">
                      {planet.helioDistanceAu.toFixed(2)} AU
                    </td>
                    <td className="tabular-nums py-3.5 px-4 text-[#C7D0E4]">
                      {planet.geoDistanceAu.toFixed(2)} AU
                    </td>
                    <td className="tabular-nums py-3.5 px-4 text-[#C7D0E4]">
                      {planet.magnitude.toFixed(1)}
                    </td>
                    <td className="py-3.5 px-4 text-[#C7D0E4]">{planet.constellationName}</td>
                    <td className="py-3.5 pl-4 text-xs leading-relaxed text-[#9AA6C1]">
                      {planet.visibilityEstimate}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Notable Astronomical Events */}
        <div>
          <div className="flex items-center gap-2">
            <Sparkles aria-hidden="true" className="h-4 w-4 text-[#D9B66C]" />
            <h3 className="text-2xl font-semibold tracking-[-0.02em] text-[#F2F4FA]">
              Astronomical Events Near {report.isoDate}
            </h3>
          </div>

          {events.length > 0 ? (
            <ul className="mt-6 divide-y divide-white/8 border-y border-white/8">
              {events.map((event) => (
                <li
                  key={event.id}
                  className="grid gap-2 py-4 sm:grid-cols-[190px_1fr] sm:items-baseline sm:gap-6"
                >
                  <div className="inline-flex items-center gap-2 text-xs text-[#9AA6C1]">
                    <CalendarClock aria-hidden="true" className="h-3.5 w-3.5 text-[#8B6CFF]" />
                    <span className="tabular-nums">{formatUtcDateTime(event.utcIso)}</span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[#F2F4FA]">
                      {event.title}
                      {event.isExactDay ? (
                        <span className="ml-2 rounded-full bg-[#D9B66C]/15 px-2 py-0.5 text-[11px] font-medium text-[#D9B66C]">
                          This date
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-1 text-xs text-[#9AA6C1]">{event.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 rounded-xl border border-white/8 bg-[#0B1224]/45 p-5 text-sm text-[#9AA6C1]">
              No primary lunar quarter, equinox, solstice, or eclipse falls within the immediate
              search window around {report.isoDate} (UTC).
            </p>
          )}
        </div>

        {/* Transparency note */}
        <p className="border-t border-white/8 pt-6 text-xs leading-relaxed text-[#6E7A96]">
          Calculated locally with <strong className="font-medium text-[#9AA6C1]">astronomy-engine</strong>{' '}
          (VSOP87/NOVAS-based ephemeris). Date-only snapshots use 12:00 UTC. Visibility notes do not
          account for local weather, light pollution, or terrain. Weather, historical archives, and
          geocoding connect in later stages.
        </p>
      </div>
    </motion.section>
  );
}
