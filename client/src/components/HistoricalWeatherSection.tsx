import {
  AlertCircle,
  CloudRain,
  Compass,
  Droplets,
  ExternalLink,
  Loader2,
  RefreshCw,
  Thermometer,
  Wind,
} from 'lucide-react';
import type { ResolvedLocation } from '../types/astronomy';
import type { AsyncSectionState, WeatherResponse } from '../types/data';

interface HistoricalWeatherSectionProps {
  date: string;
  location: ResolvedLocation | null;
  state: AsyncSectionState<WeatherResponse>;
  onRetry: () => void;
}

function fmt(value: number | null, unit: string, digits = 1): string {
  return value === null ? '—' : `${value.toFixed(digits)}${unit}`;
}

export function HistoricalWeatherSection({
  date,
  location,
  state,
  onRetry,
}: HistoricalWeatherSectionProps) {
  return (
    <section
      id="weather"
      aria-labelledby="weather-heading"
      className="border-t border-white/8 px-5 py-20 sm:px-8"
    >
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#4DA3FF]">
              Open-Meteo Archive · Reanalysis estimate
            </p>
            <h2
              id="weather-heading"
              className="mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-[#F2F4FA] sm:text-3xl"
            >
              Historical Weather
            </h2>
          </div>

          {location ? (
            <p className="tabular-nums text-xs text-[#9AA6C1]">
              {location.label} · {date}
            </p>
          ) : null}
        </div>

        <div className="mt-8">
          {!location ? (
            <div className="rounded-xl border border-white/8 bg-[#0B1224]/50 p-5 text-sm text-[#9AA6C1]">
              Add a city or coordinates in the explorer above to load historical weather reanalysis
              estimates for {date}.
            </div>
          ) : state.status === 'loading' || state.status === 'idle' ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-white/8 bg-[#0B1224]/45 p-6 text-sm text-[#9AA6C1]">
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin text-[#4DA3FF]" />
              Loading Open-Meteo reanalysis archive for {location.label}…
            </div>
          ) : state.status === 'error' ? (
            <div
              role="alert"
              className="flex flex-col gap-4 rounded-xl border border-[#FF7A8A]/25 bg-[#0B1224]/60 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <p className="inline-flex items-start gap-2 text-sm text-[#FF7A8A]">
                <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                {state.message}
              </p>
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-white/14 px-3.5 py-2 text-xs font-medium text-[#F2F4FA] transition-[border-color,transform] duration-150 ease-out hover:border-white/30 active:scale-[0.96]"
              >
                <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
                Retry weather
              </button>
            </div>
          ) : state.data.status === 'unavailable' || !state.data.metrics ? (
            <div className="rounded-xl border border-white/8 bg-[#0B1224]/50 p-5 text-sm leading-relaxed text-[#9AA6C1]">
              {state.data.unavailableReason ??
                'No weather reanalysis archive record is available for this date and location.'}
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full border border-[#D9B66C]/35 bg-[#D9B66C]/10 px-2.5 py-0.5 font-medium text-[#D9B66C]">
                  ERA5 reanalysis estimate
                </span>
                <span className="text-[#9AA6C1]">
                  {state.data.metrics.conditionLabel} · Time zone: {state.data.timeZone}
                </span>
                {state.data.cache === 'stale' ? (
                  <span className="rounded-full border border-[#FF7A8A]/35 bg-[#FF7A8A]/10 px-2 py-0.5 text-[#FF7A8A]">
                    Cached fallback
                  </span>
                ) : null}
              </div>

              <dl className="grid grid-cols-2 gap-x-6 gap-y-6 border-y border-white/8 py-7 sm:grid-cols-3 lg:grid-cols-5">
                <div>
                  <dt className="inline-flex items-center gap-1.5 text-xs text-[#8793AF]">
                    <Thermometer aria-hidden="true" className="h-3.5 w-3.5 text-[#D9B66C]" />
                    Mean / Range
                  </dt>
                  <dd className="tabular-nums mt-1.5 text-2xl font-semibold text-[#F2F4FA]">
                    {fmt(state.data.metrics.temperatureMeanC, '°C')}
                  </dd>
                  <dd className="tabular-nums mt-0.5 text-xs text-[#9AA6C1]">
                    High {fmt(state.data.metrics.temperatureMaxC, '°')} · Low{' '}
                    {fmt(state.data.metrics.temperatureMinC, '°')}
                  </dd>
                </div>

                <div>
                  <dt className="inline-flex items-center gap-1.5 text-xs text-[#8793AF]">
                    <CloudRain aria-hidden="true" className="h-3.5 w-3.5 text-[#4DA3FF]" />
                    Rainfall
                  </dt>
                  <dd className="tabular-nums mt-1.5 text-2xl font-semibold text-[#F2F4FA]">
                    {fmt(state.data.metrics.precipitationMm, ' mm')}
                  </dd>
                  <dd className="mt-0.5 text-xs text-[#9AA6C1]">Daily total</dd>
                </div>

                <div>
                  <dt className="inline-flex items-center gap-1.5 text-xs text-[#8793AF]">
                    <Droplets aria-hidden="true" className="h-3.5 w-3.5 text-[#8B6CFF]" />
                    Humidity
                  </dt>
                  <dd className="tabular-nums mt-1.5 text-2xl font-semibold text-[#F2F4FA]">
                    {fmt(state.data.metrics.humidityMeanPercent, '%', 0)}
                  </dd>
                  <dd className="mt-0.5 text-xs text-[#9AA6C1]">Daily mean</dd>
                </div>

                <div>
                  <dt className="inline-flex items-center gap-1.5 text-xs text-[#8793AF]">
                    <Wind aria-hidden="true" className="h-3.5 w-3.5 text-[#C7D0E4]" />
                    Max wind
                  </dt>
                  <dd className="tabular-nums mt-1.5 text-2xl font-semibold text-[#F2F4FA]">
                    {fmt(state.data.metrics.windSpeedMaxKmh, ' km/h')}
                  </dd>
                  <dd className="mt-0.5 text-xs text-[#9AA6C1]">Peak 10m speed</dd>
                </div>

                <div>
                  <dt className="inline-flex items-center gap-1.5 text-xs text-[#8793AF]">
                    <Compass aria-hidden="true" className="h-3.5 w-3.5 text-[#5CD6A9]" />
                    Wind direction
                  </dt>
                  <dd className="tabular-nums mt-1.5 text-2xl font-semibold text-[#F2F4FA]">
                    {state.data.metrics.windCompass ?? '—'}
                  </dd>
                  <dd className="tabular-nums mt-0.5 text-xs text-[#9AA6C1]">
                    {state.data.metrics.windDirectionDeg !== null
                      ? `${state.data.metrics.windDirectionDeg.toFixed(0)}° dominant`
                      : 'Unavailable'}
                  </dd>
                </div>
              </dl>

              <p className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E7A96]">
                <span>{state.data.notes}</span>
                <a
                  href={state.data.source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#9AA6C1] underline decoration-white/20 underline-offset-4 hover:text-[#F2F4FA]"
                >
                  {state.data.source.name}
                  <ExternalLink aria-hidden="true" className="h-3 w-3" />
                </a>
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
