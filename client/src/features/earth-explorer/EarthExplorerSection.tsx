import { type FormEvent, useMemo, useState } from 'react';
import { Globe2, Loader2, MapPin, Search, SunMedium } from 'lucide-react';
import { fetchGeocode } from '../../lib/dataApi';
import { formatCoordinates } from '../../lib/location';
import type { ResolvedLocation } from '../../types/astronomy';
import type {
  AsyncSectionState,
  GeocodeResult,
  UsgsResponse,
  WeatherResponse,
  WeatherTrendResponse,
} from '../../types/data';
import { EarthCharts } from './components/EarthCharts';
import { EarthMap } from './components/EarthMap';
import { calculateTerminatorData } from './lib/earthTerminator';

interface EarthExplorerSectionProps {
  selectedDate: string;
  selectedLocation: ResolvedLocation | null;
  weatherState: AsyncSectionState<WeatherResponse>;
  weatherTrendState: AsyncSectionState<WeatherTrendResponse>;
  earthquakeState: AsyncSectionState<UsgsResponse>;
  earthquakeMode: 'global' | 'nearby';
  minMagnitude: number;
  onEarthquakeFilterChange: (mode: 'global' | 'nearby', minMag: number) => void;
  onSelectLocation: (location: ResolvedLocation) => void;
}

const MAG_FILTERS = [1.5, 2.5, 4.0, 5.0] as const;

export function EarthExplorerSection({
  selectedDate,
  selectedLocation,
  weatherState,
  weatherTrendState,
  earthquakeState,
  earthquakeMode,
  minMagnitude,
  onEarthquakeFilterChange,
  onSelectLocation,
}: EarthExplorerSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<GeocodeResult[]>([]);

  const [utcHour, setUtcHour] = useState(12);
  const [showTerminator, setShowTerminator] = useState(true);
  const [clusterEnabled, setClusterEnabled] = useState(true);
  const [tileTheme, setTileTheme] = useState<'dark' | 'standard'>('dark');

  const terminator = useMemo(
    () => calculateTerminatorData(selectedDate, utcHour, 4),
    [selectedDate, utcHour],
  );

  const earthquakes = useMemo(
    () => (earthquakeState.status === 'success' ? earthquakeState.data.items : []),
    [earthquakeState],
  );

  async function handleCitySearch(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchError('Enter at least 2 characters to search for a city.');
      return;
    }

    setSearchLoading(true);
    setSearchError(null);
    try {
      const res = await fetchGeocode(q);
      setSearchResults(res.results);
      if (res.results.length === 0) {
        setSearchError(`No locations matched "${q}". Try another city name or click the map.`);
      }
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Unable to search cities right now.');
    } finally {
      setSearchLoading(false);
    }
  }

  function handleMapClick(lat: number, lon: number): void {
    const roundedLat = Math.round(lat * 1000) / 1000;
    const roundedLon = Math.round(lon * 1000) / 1000;
    setSearchResults([]);
    setSearchError(null);
    onSelectLocation({
      label: formatCoordinates(roundedLat, roundedLon),
      latitude: roundedLat,
      longitude: roundedLon,
      source: 'coordinates',
      timeZone: null,
    });
  }

  function handlePickCityResult(city: GeocodeResult): void {
    setSearchResults([]);
    setSearchQuery(city.label);
    setSearchError(null);
    onSelectLocation({
      label: city.label,
      latitude: city.latitude,
      longitude: city.longitude,
      source: 'geocoded',
      timeZone: city.timeZone,
    });
  }

  const weatherSummary =
    weatherState.status === 'success' && weatherState.data.status === 'available' && weatherState.data.metrics
      ? weatherState.data.metrics
      : null;

  return (
    <section
      id="earth-explorer"
      aria-labelledby="earth-explorer-heading"
      className="border-t border-white/8 px-5 py-20 sm:px-8 sm:py-24"
    >
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#4DA3FF]">
              Leaflet · OpenStreetMap · Live Terminator &amp; Seismic Layers
            </p>
            <h2
              id="earth-explorer-heading"
              className="mt-1.5 text-3xl font-semibold tracking-[-0.03em] text-[#F2F4FA] sm:text-4xl"
            >
              Interactive Earth Explorer
            </h2>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#C7D0E4]">
            <Globe2 aria-hidden="true" className="h-4 w-4 text-[#8B6CFF]" />
            {selectedLocation ? (
              <span className="tabular-nums">
                {selectedLocation.label} ({selectedLocation.latitude.toFixed(2)}°,{' '}
                {selectedLocation.longitude.toFixed(2)}°)
              </span>
            ) : (
              <span className="text-[#9AA6C1]">Click anywhere on the map or search a city</span>
            )}
          </div>
        </div>

        {/* City search + compact map controls */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="relative w-full max-w-md">
            <form onSubmit={handleCitySearch} className="flex gap-2">
              <label htmlFor="earth-city-search" className="sr-only">
                Search for a city on Earth
              </label>
              <div className="relative flex-1">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8793AF]"
                />
                <input
                  id="earth-city-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (searchError) setSearchError(null);
                  }}
                  placeholder="Search any city (e.g. Reykjavik, Cairo)"
                  className="h-10 w-full rounded-xl border border-white/12 bg-[#0B1224]/80 pl-9 pr-3 text-xs text-[#F2F4FA] placeholder:text-[#6E7A96] transition-[border-color] duration-150 ease-out hover:border-white/24 focus:border-[#4DA3FF]"
                />
              </div>
              <button
                type="submit"
                disabled={searchLoading}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#4DA3FF] px-4 text-xs font-semibold text-[#050914] transition-[background-color,transform] duration-150 ease-out hover:bg-[#70B6FF] active:scale-[0.96] disabled:opacity-75"
              >
                {searchLoading ? (
                  <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  'Find'
                )}
              </button>
            </form>

            {searchError ? (
              <p role="alert" className="mt-2 text-xs text-[#FF7A8A]">
                {searchError}
              </p>
            ) : null}

            {searchResults.length > 0 ? (
              <ul
                aria-label="Matching city search results"
                className="mt-2 divide-y divide-white/8 overflow-hidden rounded-xl border border-white/12 bg-[#0B1224]/95 shadow-xl"
              >
                {searchResults.map((city) => (
                  <li key={city.id}>
                    <button
                      type="button"
                      onClick={() => handlePickCityResult(city)}
                      className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs text-[#F2F4FA] transition-colors duration-150 ease-out hover:bg-white/6"
                    >
                      <span className="inline-flex items-center gap-2">
                        <MapPin aria-hidden="true" className="h-3.5 w-3.5 text-[#4DA3FF]" />
                        {city.label}
                      </span>
                      <span className="tabular-nums text-[11px] text-[#8793AF]">
                        {city.timeZone ?? 'UTC'}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          {/* Layer & style toggles */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setShowTerminator((v) => !v)}
              aria-pressed={showTerminator}
              className={`rounded-full border px-3 py-1.5 transition-[background-color,border-color,color] duration-150 ease-out ${
                showTerminator
                  ? 'border-[#8B6CFF]/60 bg-[#8B6CFF]/18 text-[#F2F4FA]'
                  : 'border-white/12 text-[#9AA6C1] hover:border-white/25'
              }`}
            >
              Day / Night
            </button>
            <button
              type="button"
              onClick={() => setClusterEnabled((v) => !v)}
              aria-pressed={clusterEnabled}
              className={`rounded-full border px-3 py-1.5 transition-[background-color,border-color,color] duration-150 ease-out ${
                clusterEnabled
                  ? 'border-[#5CD6A9]/55 bg-[#5CD6A9]/15 text-[#F2F4FA]'
                  : 'border-white/12 text-[#9AA6C1] hover:border-white/25'
              }`}
            >
              Cluster quakes
            </button>
            <button
              type="button"
              onClick={() => setTileTheme((t) => (t === 'dark' ? 'standard' : 'dark'))}
              className="rounded-full border border-white/12 px-3 py-1.5 text-[#C7D0E4] transition-[border-color,color] duration-150 ease-out hover:border-white/25 hover:text-[#F2F4FA]"
            >
              Map: {tileTheme === 'dark' ? 'Dark' : 'Standard'}
            </button>
          </div>
        </div>

        {/* Leaflet Map */}
        <EarthMap
          selectedLocation={selectedLocation}
          earthquakes={earthquakes}
          terminator={terminator}
          showTerminator={showTerminator}
          clusterEnabled={clusterEnabled}
          tileTheme={tileTheme}
          onPickLocation={handleMapClick}
        />

        {/* Terminator legend & earthquake filters */}
        <div className="grid gap-6 border-y border-white/8 py-5 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          {/* UTC Snapshot Slider for Day/Night */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <label
                htmlFor="terminator-utc-hour"
                className="inline-flex items-center gap-1.5 font-medium text-[#C7D0E4]"
              >
                <SunMedium aria-hidden="true" className="h-3.5 w-3.5 text-[#D9B66C]" />
                Solar terminator snapshot (UTC)
              </label>
              <span className="tabular-nums text-[#D9B66C]">
                {selectedDate} {String(utcHour).padStart(2, '0')}:00 UTC · Sun overhead{' '}
                {terminator.subsolar.lat.toFixed(1)}°, {terminator.subsolar.lng.toFixed(1)}°
              </span>
            </div>
            <input
              id="terminator-utc-hour"
              type="range"
              min={0}
              max={23}
              step={1}
              value={utcHour}
              onChange={(e) => setUtcHour(Number(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-full bg-white/12 accent-[#D9B66C]"
            />
            <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#8793AF]">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#D9B66C]" aria-hidden="true" /> Subsolar point
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm border border-[#8B6CFF]/60 bg-[#050914]/65" aria-hidden="true" />{' '}
                  Night side (UTC snapshot)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#4DA3FF]" aria-hidden="true" /> M&lt;4.5
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#D9B66C]" aria-hidden="true" /> M4.5–5.9
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#FF5C75]" aria-hidden="true" /> M6.0+
                </span>
              </div>
              <button
                type="button"
                onClick={() => setUtcHour(12)}
                className="text-[#9AA6C1] underline decoration-white/20 underline-offset-4 hover:text-[#F2F4FA]"
              >
                Reset 12:00 UTC
              </button>
            </div>
          </div>

          {/* Earthquake scope & minimum magnitude filters */}
          <div className="flex flex-col gap-3 border-t border-white/8 pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#8793AF]">Quakes:</span>
              <button
                type="button"
                onClick={() => onEarthquakeFilterChange('global', minMagnitude)}
                aria-pressed={earthquakeMode === 'global'}
                className={`rounded-full border px-2.5 py-1 ${
                  earthquakeMode === 'global'
                    ? 'border-[#5CD6A9]/55 bg-[#5CD6A9]/15 text-[#F2F4FA]'
                    : 'border-white/10 text-[#9AA6C1] hover:border-white/25'
                }`}
              >
                Global
              </button>
              <button
                type="button"
                disabled={!selectedLocation}
                onClick={() => onEarthquakeFilterChange('nearby', minMagnitude)}
                aria-pressed={earthquakeMode === 'nearby'}
                className={`rounded-full border px-2.5 py-1 disabled:cursor-not-allowed disabled:opacity-45 ${
                  earthquakeMode === 'nearby'
                    ? 'border-[#5CD6A9]/55 bg-[#5CD6A9]/15 text-[#F2F4FA]'
                    : 'border-white/10 text-[#9AA6C1] enabled:hover:border-white/25'
                }`}
              >
                Near location
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="mr-1 text-[#8793AF]">Min mag:</span>
              {MAG_FILTERS.map((mag) => (
                <button
                  key={mag}
                  type="button"
                  onClick={() => onEarthquakeFilterChange(earthquakeMode, mag)}
                  aria-pressed={minMagnitude === mag}
                  className={`tabular-nums rounded-md border px-2 py-0.5 text-[11px] ${
                    minMagnitude === mag
                      ? 'border-[#8B6CFF]/65 bg-[#8B6CFF]/18 text-[#F2F4FA]'
                      : 'border-white/10 text-[#9AA6C1] hover:border-white/25'
                  }`}
                >
                  M{mag.toFixed(1)}+
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Accessible snapshot summary strip (non-map alternative) */}
        {selectedLocation && weatherSummary ? (
          <p className="text-xs leading-relaxed text-[#9AA6C1]">
            <strong className="font-medium text-[#F2F4FA]">{selectedLocation.label}</strong> on{' '}
            <span className="tabular-nums">{selectedDate}</span>: ERA5 reanalysis estimate{' '}
            <span className="tabular-nums text-[#C7D0E4]">
              {weatherSummary.temperatureMeanC !== null
                ? `${weatherSummary.temperatureMeanC.toFixed(1)}°C`
                : 'temp unavailable'}
            </span>
            , {weatherSummary.conditionLabel.toLowerCase()}, rainfall{' '}
            <span className="tabular-nums text-[#C7D0E4]">
              {weatherSummary.precipitationMm !== null
                ? `${weatherSummary.precipitationMm.toFixed(1)} mm`
                : '—'}
            </span>
            , humidity{' '}
            <span className="tabular-nums text-[#C7D0E4]">
              {weatherSummary.humidityMeanPercent !== null
                ? `${weatherSummary.humidityMeanPercent.toFixed(0)}%`
                : '—'}
            </span>
            , peak wind{' '}
            <span className="tabular-nums text-[#C7D0E4]">
              {weatherSummary.windSpeedMaxKmh !== null
                ? `${weatherSummary.windSpeedMaxKmh.toFixed(1)} km/h`
                : '—'}
            </span>
            . Gridded reanalysis values are estimates, not street-level station observations.
          </p>
        ) : null}

        {/* Responsive SVG Charts */}
        <EarthCharts
          earthquakes={earthquakes}
          weatherTrendState={weatherTrendState}
          selectedDate={selectedDate}
        />

        <p className="text-xs leading-relaxed text-[#6E7A96]">
          Day/night terminator is calculated for the selected date and UTC hour (not your live local
          clock) using <strong className="font-medium text-[#9AA6C1]">astronomy-engine</strong>. Map
          tiles served free by OpenStreetMap contributors — no paid API keys required. Full tabular
          earthquake records and keyboard-navigable links appear in the Earthquake Activity section
          below.
        </p>
      </div>
    </section>
  );
}

export default EarthExplorerSection;
