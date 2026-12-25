import { Activity, AlertCircle, ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import type { ResolvedLocation } from '../types/astronomy';
import type { AsyncSectionState, UsgsResponse } from '../types/data';

interface EarthquakeActivitySectionProps {
  date: string;
  location: ResolvedLocation | null;
  mode: 'global' | 'nearby';
  onModeChange: (mode: 'global' | 'nearby') => void;
  state: AsyncSectionState<UsgsResponse>;
  onRetry: () => void;
}

function magnitudeBadgeClass(mag: number | null): string {
  if (mag === null) return 'border-white/15 bg-white/5 text-[#C7D0E4]';
  if (mag >= 6.0) return 'border-[#FF7A8A]/45 bg-[#FF7A8A]/15 text-[#FF9BA7]';
  if (mag >= 4.5) return 'border-[#D9B66C]/45 bg-[#D9B66C]/15 text-[#E5C989]';
  return 'border-[#4DA3FF]/35 bg-[#4DA3FF]/12 text-[#8FC5FF]';
}

function formatUtcTime(iso: string | null): string {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
    timeZoneName: 'short',
  }).format(new Date(iso));
}

export function EarthquakeActivitySection({
  date,
  location,
  mode,
  onModeChange,
  state,
  onRetry,
}: EarthquakeActivitySectionProps) {
  return (
    <section
      id="earthquakes"
      aria-labelledby="earthquakes-heading"
      className="border-t border-white/8 px-5 py-20 sm:px-8"
    >
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#5CD6A9]">
              USGS Earthquake Hazards Program (UTC day)
            </p>
            <h2
              id="earthquakes-heading"
              className="mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-[#F2F4FA] sm:text-3xl"
            >
              Earthquake Activity
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => onModeChange('global')}
              aria-pressed={mode === 'global'}
              className={`rounded-full border px-3 py-1 transition-[background-color,border-color,color] duration-150 ease-out ${
                mode === 'global'
                  ? 'border-[#5CD6A9]/55 bg-[#5CD6A9]/15 text-[#F2F4FA]'
                  : 'border-white/10 text-[#9AA6C1] hover:border-white/25 hover:text-[#F2F4FA]'
              }`}
            >
              Global (M4.0+)
            </button>
            <button
              type="button"
              disabled={!location}
              onClick={() => onModeChange('nearby')}
              aria-pressed={mode === 'nearby'}
              title={
                location
                  ? `Search within 1,000 km of ${location.label} (M1.5+)`
                  : 'Select a location to enable nearby search'
              }
              className={`rounded-full border px-3 py-1 transition-[background-color,border-color,color] duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-45 ${
                mode === 'nearby'
                  ? 'border-[#5CD6A9]/55 bg-[#5CD6A9]/15 text-[#F2F4FA]'
                  : 'border-white/10 text-[#9AA6C1] enabled:hover:border-white/25 enabled:hover:text-[#F2F4FA]'
              }`}
            >
              Near location (1,000 km)
            </button>
          </div>
        </div>

        <div className="mt-8">
          {state.status === 'loading' || state.status === 'idle' ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-white/8 bg-[#0B1224]/45 p-6 text-sm text-[#9AA6C1]">
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin text-[#5CD6A9]" />
              Querying USGS seismic catalog for {date}…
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
                Retry USGS
              </button>
            </div>
          ) : state.data.items.length === 0 ? (
            <div className="space-y-2 rounded-xl border border-white/8 bg-[#0B1224]/50 p-5 text-sm text-[#9AA6C1]">
              <p className="inline-flex items-center gap-2 text-[#C7D0E4]">
                <Activity aria-hidden="true" className="h-4 w-4 text-[#5CD6A9]" />
                No USGS catalog records matched {date} (UTC) with M
                {state.data.filter.minMagnitude.toFixed(1)}+.
              </p>
              <p className="text-xs leading-relaxed text-[#6E7A96]">{state.data.note}</p>
            </div>
          ) : (
            <div className="space-y-5">
              <p className="tabular-nums text-xs text-[#9AA6C1]">
                Showing {state.data.items.length} of {state.data.totalCount} catalog record
                {state.data.totalCount === 1 ? '' : 's'} (M
                {state.data.filter.minMagnitude.toFixed(1)}+, {state.data.mode}
                {state.data.filter.radiusKm ? ` · ${state.data.filter.radiusKm} km radius` : ''}).
              </p>

              <div className="overflow-x-auto border-y border-white/8">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/8 text-xs font-medium text-[#8793AF]">
                      <th className="py-3 pr-4">Magnitude</th>
                      <th className="py-3 px-4">Location</th>
                      <th className="py-3 px-4">Depth</th>
                      <th className="py-3 px-4">Time (UTC)</th>
                      <th className="py-3 pl-4 text-right">Record</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6">
                    {state.data.items.map((eq) => (
                      <tr key={eq.id} className="hover:bg-white/[0.02]">
                        <td className="py-3.5 pr-4">
                          <span
                            className={`tabular-nums inline-flex rounded-md border px-2 py-0.5 text-xs font-semibold ${magnitudeBadgeClass(
                              eq.magnitude,
                            )}`}
                          >
                            {eq.magnitude !== null ? `M ${eq.magnitude.toFixed(1)}` : 'N/A'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-[#F2F4FA]">
                          {eq.place}
                          {eq.tsunami ? (
                            <span className="ml-2 rounded-full bg-[#FF7A8A]/15 px-2 py-0.5 text-[11px] font-medium text-[#FF9BA7]">
                              Tsunami flag
                            </span>
                          ) : null}
                        </td>
                        <td className="tabular-nums py-3.5 px-4 text-[#C7D0E4]">
                          {eq.depthKm !== null ? `${eq.depthKm.toFixed(1)} km` : '—'}
                        </td>
                        <td className="tabular-nums py-3.5 px-4 text-[#C7D0E4]">
                          {formatUtcTime(eq.timestampIso)}
                        </td>
                        <td className="py-3.5 pl-4 text-right">
                          {eq.url ? (
                            <a
                              href={eq.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-[#9AA6C1] underline decoration-white/20 underline-offset-4 hover:text-[#F2F4FA]"
                            >
                              USGS
                              <ExternalLink aria-hidden="true" className="h-3 w-3" />
                            </a>
                          ) : (
                            <span className="text-xs text-[#6E7A96]">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E7A96]">
                <span className="max-w-3xl">{state.data.note}</span>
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
