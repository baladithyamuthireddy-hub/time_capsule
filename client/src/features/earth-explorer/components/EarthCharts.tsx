import type { AsyncSectionState, EarthquakeItem, WeatherTrendResponse } from '../../../types/data';
import { extractRoughRegion } from '../lib/earthCluster';

interface EarthChartsProps {
  earthquakes: readonly EarthquakeItem[];
  weatherTrendState: AsyncSectionState<WeatherTrendResponse>;
  selectedDate: string;
}

const MAG_BUCKETS = [
  { label: '< 3.0', test: (m: number) => m < 3.0, color: '#6E95F5' },
  { label: '3.0–3.9', test: (m: number) => m >= 3.0 && m < 4.0, color: '#4DA3FF' },
  { label: '4.0–4.9', test: (m: number) => m >= 4.0 && m < 5.0, color: '#5CD6A9' },
  { label: '5.0–5.9', test: (m: number) => m >= 5.0 && m < 6.0, color: '#D9B66C' },
  { label: '6.0+', test: (m: number) => m >= 6.0, color: '#FF7A8A' },
] as const;

export function EarthCharts({ earthquakes, weatherTrendState, selectedDate }: EarthChartsProps) {
  const bucketCounts = MAG_BUCKETS.map((b) => ({
    ...b,
    count: earthquakes.filter((eq) => eq.magnitude !== null && b.test(eq.magnitude)).length,
  }));
  const maxBucket = Math.max(1, ...bucketCounts.map((b) => b.count));

  // Top regions
  const regionCounts = new Map<string, number>();
  for (const eq of earthquakes) {
    const region = extractRoughRegion(eq.place);
    regionCounts.set(region, (regionCounts.get(region) ?? 0) + 1);
  }
  const topRegions = [...regionCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const maxRegion = Math.max(1, ...topRegions.map((r) => r[1]));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Earthquake Magnitude Distribution & Top Regions */}
      <div className="rounded-2xl border border-white/10 bg-[#0B1224]/55 p-5">
        <h3 className="text-sm font-semibold text-[#F2F4FA]">
          Seismic Magnitude Distribution
        </h3>
        <p className="mt-0.5 text-xs text-[#8793AF]">
          {earthquakes.length} active filtered USGS record{earthquakes.length === 1 ? '' : 's'}
        </p>

        {earthquakes.length === 0 ? (
          <p className="mt-6 text-xs text-[#9AA6C1]">
            No earthquake records match the current date, magnitude, and scope filters.
          </p>
        ) : (
          <>
            <svg
              viewBox="0 0 340 132"
              role="img"
              aria-label="Bar chart of earthquake magnitude distribution"
              className="mt-5 h-auto w-full"
            >
              {bucketCounts.map((b, i) => {
                const x = 14 + i * 64;
                const barH = (b.count / maxBucket) * 76;
                const y = 96 - barH;
                return (
                  <g key={b.label}>
                    <rect
                      x={x}
                      y={y}
                      width="44"
                      height={Math.max(b.count > 0 ? 4 : 1, barH)}
                      rx="4"
                      fill={b.count > 0 ? b.color : 'rgba(255,255,255,0.08)'}
                      fillOpacity={b.count > 0 ? 0.85 : 1}
                    />
                    <text
                      x={x + 22}
                      y={y - 6}
                      textAnchor="middle"
                      fill="#F2F4FA"
                      fontSize="11"
                      fontWeight="600"
                    >
                      {b.count}
                    </text>
                    <text
                      x={x + 22}
                      y="116"
                      textAnchor="middle"
                      fill="#9AA6C1"
                      fontSize="10"
                    >
                      {b.label}
                    </text>
                  </g>
                );
              })}
            </svg>

            {topRegions.length > 0 ? (
              <div className="mt-5 border-t border-white/8 pt-4">
                <p className="mb-2.5 text-[11px] font-medium text-[#8793AF]">
                  Regional activity snapshot
                </p>
                <ul className="space-y-2">
                  {topRegions.map(([region, count]) => (
                    <li key={region} className="grid grid-cols-[1fr_auto] items-center gap-3 text-xs">
                      <div className="min-w-0">
                        <div className="flex justify-between gap-2 text-[#C7D0E4]">
                          <span className="truncate">{region}</span>
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/8">
                          <div
                            className="h-full rounded-full bg-[#5CD6A9]/75"
                            style={{ width: `${(count / maxRegion) * 100}%` }}
                          />
                        </div>
                      </div>
                      <span className="tabular-nums text-[#9AA6C1]">{count}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        )}
      </div>

      {/* 7-Day Historical Weather Trend */}
      <div className="rounded-2xl border border-white/10 bg-[#0B1224]/55 p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#F2F4FA]">
              7-Day Temperature &amp; Rainfall Trend
            </h3>
            <p className="mt-0.5 text-xs text-[#8793AF]">
              Centered on {selectedDate} · ERA5 reanalysis estimate
            </p>
          </div>
          <span className="shrink-0 rounded-full border border-[#D9B66C]/35 bg-[#D9B66C]/10 px-2 py-0.5 text-[10px] font-medium text-[#D9B66C]">
            Reanalysis
          </span>
        </div>

        {weatherTrendState.status === 'idle' ? (
          <p className="mt-6 text-xs leading-relaxed text-[#9AA6C1]">
            Select a location on the map or search for a city above to inspect the surrounding 7-day
            ERA5 temperature range and rainfall estimate.
          </p>
        ) : weatherTrendState.status === 'loading' ? (
          <p className="mt-6 text-xs text-[#9AA6C1]">Loading multi-day Open-Meteo trend…</p>
        ) : weatherTrendState.status === 'error' ? (
          <p className="mt-6 text-xs text-[#FF7A8A]">{weatherTrendState.message}</p>
        ) : weatherTrendState.data.status === 'unavailable' || weatherTrendState.data.points.length === 0 ? (
          <p className="mt-6 text-xs leading-relaxed text-[#9AA6C1]">
            {weatherTrendState.data.unavailableReason ??
              'No multi-day weather reanalysis data is available for this date.'}
          </p>
        ) : (
          (() => {
            const pts = weatherTrendState.data.points;
            const temps = pts.flatMap((p) =>
              [p.temperatureMinC, p.temperatureMaxC, p.temperatureMeanC].filter(
                (v): v is number => v !== null,
              ),
            );
            const minT = temps.length ? Math.floor(Math.min(...temps) - 2) : 0;
            const maxT = temps.length ? Math.ceil(Math.max(...temps) + 2) : 30;
            const spanT = Math.max(1, maxT - minT);

            const maxRain = Math.max(
              5,
              ...pts.map((p) => p.precipitationMm ?? 0),
            );

            const plotW = 290;
            const plotH = 112;
            const xLeft = 36;
            const yTop = 18;
            const xAt = (idx: number) =>
              pts.length <= 1 ? xLeft + plotW / 2 : xLeft + (idx / (pts.length - 1)) * plotW;
            const yTemp = (t: number) => yTop + (1 - (t - minT) / spanT) * plotH;

            const meanPoints = pts
              .map((p, i) => (p.temperatureMeanC !== null ? `${xAt(i)},${yTemp(p.temperatureMeanC)}` : null))
              .filter((s): s is string => s !== null)
              .join(' ');

            const selectedIdx = pts.findIndex((p) => p.date === selectedDate);

            return (
              <div className="mt-4">
                <svg
                  viewBox="0 0 344 166"
                  role="img"
                  aria-label={`7-day temperature and rainfall trend around ${selectedDate}`}
                  className="h-auto w-full"
                >
                  {/* Grid lines */}
                  {[0, 0.5, 1].map((frac) => {
                    const y = yTop + frac * plotH;
                    const tempLabel = Math.round(maxT - frac * spanT);
                    return (
                      <g key={frac}>
                        <line
                          x1={xLeft}
                          y1={y}
                          x2={xLeft + plotW}
                          y2={y}
                          stroke="rgba(255,255,255,0.08)"
                          strokeWidth="0.75"
                        />
                        <text
                          x={xLeft - 6}
                          y={y + 3}
                          textAnchor="end"
                          fill="#8793AF"
                          fontSize="9"
                        >
                          {tempLabel}°
                        </text>
                      </g>
                    );
                  })}

                  {/* Selected date highlight line */}
                  {selectedIdx >= 0 ? (
                    <line
                      x1={xAt(selectedIdx)}
                      y1={yTop - 6}
                      x2={xAt(selectedIdx)}
                      y2={yTop + plotH}
                      stroke="#D9B66C"
                      strokeDasharray="3 3"
                      strokeWidth="1"
                      opacity="0.75"
                    />
                  ) : null}

                  {/* Rainfall bars (subtle electric blue along bottom) */}
                  {pts.map((p, i) => {
                    const rain = p.precipitationMm ?? 0;
                    const barH = (rain / maxRain) * 34;
                    return (
                      <rect
                        key={`rain-${p.date}`}
                        x={xAt(i) - 7}
                        y={yTop + plotH - barH}
                        width="14"
                        height={barH}
                        rx="2"
                        fill="#4DA3FF"
                        fillOpacity="0.32"
                      />
                    );
                  })}

                  {/* Min–Max vertical whiskers */}
                  {pts.map((p, i) => {
                    if (p.temperatureMinC === null || p.temperatureMaxC === null) return null;
                    return (
                      <line
                        key={`range-${p.date}`}
                        x1={xAt(i)}
                        y1={yTemp(p.temperatureMaxC)}
                        x2={xAt(i)}
                        y2={yTemp(p.temperatureMinC)}
                        stroke="#8B6CFF"
                        strokeOpacity="0.55"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    );
                  })}

                  {/* Mean temperature line */}
                  {meanPoints ? (
                    <polyline
                      points={meanPoints}
                      fill="none"
                      stroke="#F2F4FA"
                      strokeWidth="2"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  ) : null}

                  {/* Nodes & date labels */}
                  {pts.map((p, i) => {
                    const isSelected = p.date === selectedDate;
                    return (
                      <g key={`pt-${p.date}`}>
                        {p.temperatureMeanC !== null ? (
                          <circle
                            cx={xAt(i)}
                            cy={yTemp(p.temperatureMeanC)}
                            r={isSelected ? 4.2 : 2.8}
                            fill={isSelected ? '#D9B66C' : '#F2F4FA'}
                          />
                        ) : null}
                        <text
                          x={xAt(i)}
                          y={yTop + plotH + 18}
                          textAnchor="middle"
                          fill={isSelected ? '#D9B66C' : '#8793AF'}
                          fontSize="9"
                          fontWeight={isSelected ? '600' : '400'}
                        >
                          {p.date.slice(5)}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                <div className="mt-2 flex flex-wrap gap-4 text-[11px] text-[#8793AF]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-0.5 w-3 bg-[#F2F4FA]" aria-hidden="true" /> Mean °C
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-1 rounded-full bg-[#8B6CFF]/75" aria-hidden="true" />{' '}
                    Daily min–max
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-[#4DA3FF]/45" aria-hidden="true" />{' '}
                    Rainfall (max {maxRain.toFixed(1)} mm)
                  </span>
                </div>
              </div>
            );
          })()
        )}
      </div>
    </div>
  );
}
