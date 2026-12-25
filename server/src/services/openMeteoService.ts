import { env } from '../config/env.js';
import { sharedApiCache, type TtlCache } from '../lib/cache.js';
import { fetchJson } from '../lib/httpClient.js';

export type CacheStatus = 'fresh-miss' | 'hit' | 'stale';

export interface GeocodeResult {
  id: number;
  name: string;
  admin1: string | null;
  country: string | null;
  countryCode: string | null;
  latitude: number;
  longitude: number;
  timeZone: string | null;
  label: string;
}

export interface GeocodeResponse {
  query: string;
  results: GeocodeResult[];
  source: {
    name: string;
    url: string;
  };
  cache: CacheStatus;
}

export interface WeatherMetrics {
  temperatureMeanC: number | null;
  temperatureMaxC: number | null;
  temperatureMinC: number | null;
  precipitationMm: number | null;
  humidityMeanPercent: number | null;
  windSpeedMaxKmh: number | null;
  windDirectionDeg: number | null;
  windCompass: string | null;
  weatherCode: number | null;
  conditionLabel: string;
}

export interface WeatherResponse {
  date: string;
  latitude: number;
  longitude: number;
  timeZone: string;
  dataKind: 'reanalysis-estimate';
  status: 'available' | 'unavailable';
  unavailableReason: string | null;
  metrics: WeatherMetrics | null;
  notes: string;
  source: {
    name: string;
    dataset: string;
    url: string;
  };
  cache: CacheStatus;
}

interface OpenMeteoGeocodeRaw {
  results?: Array<{
    id?: number;
    name?: string;
    admin1?: string;
    country?: string;
    country_code?: string;
    latitude?: number;
    longitude?: number;
    timezone?: string;
  }>;
}

interface OpenMeteoArchiveRaw {
  timezone?: string;
  daily?: {
    time?: string[];
    weather_code?: Array<number | null>;
    temperature_2m_mean?: Array<number | null>;
    temperature_2m_max?: Array<number | null>;
    temperature_2m_min?: Array<number | null>;
    precipitation_sum?: Array<number | null>;
    relative_humidity_2m_mean?: Array<number | null>;
    wind_speed_10m_max?: Array<number | null>;
    wind_direction_10m_dominant?: Array<number | null>;
  };
}

const ARCHIVE_MIN_DATE = '1940-01-01';

const WMO_LABELS: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  56: 'Light freezing drizzle',
  57: 'Dense freezing drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  66: 'Light freezing rain',
  67: 'Heavy freezing rain',
  71: 'Slight snowfall',
  73: 'Moderate snowfall',
  75: 'Heavy snowfall',
  77: 'Snow grains',
  80: 'Slight rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  85: 'Slight snow showers',
  86: 'Heavy snow showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with slight hail',
  99: 'Thunderstorm with heavy hail',
};

const COMPASS_POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;

export function degreesToCompass(deg: number | null): string | null {
  if (deg === null || !Number.isFinite(deg)) {
    return null;
  }
  const normalized = ((deg % 360) + 360) % 360;
  const index = Math.round(normalized / 45) % 8;
  return COMPASS_POINTS[index] ?? null;
}

export function getWmoConditionLabel(code: number | null): string {
  if (code === null || !Number.isFinite(code)) {
    return 'Unknown condition';
  }
  return WMO_LABELS[code] ?? `WMO code ${code}`;
}

function isHistoricalLagDate(isoDate: string): boolean {
  const dateMs = Date.parse(`${isoDate}T00:00:00Z`);
  const cutoffMs = Date.now() - 5 * 86_400_000;
  return dateMs > cutoffMs;
}

function numOrNull(arr: Array<number | null> | undefined, idx = 0): number | null {
  const val = arr?.[idx];
  return typeof val === 'number' && Number.isFinite(val) ? val : null;
}

export interface WeatherTrendPoint {
  date: string;
  temperatureMeanC: number | null;
  temperatureMaxC: number | null;
  temperatureMinC: number | null;
  precipitationMm: number | null;
}

export interface WeatherTrendResponse {
  centerDate: string;
  latitude: number;
  longitude: number;
  timeZone: string;
  dataKind: 'reanalysis-estimate';
  status: 'available' | 'unavailable';
  unavailableReason: string | null;
  points: WeatherTrendPoint[];
  source: {
    name: string;
    dataset: string;
    url: string;
  };
  cache: CacheStatus;
}

function shiftIsoDate(isoDate: string, days: number): string {
  const ms = Date.parse(`${isoDate}T12:00:00Z`) + days * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

export async function getWeatherTrend(
  centerDate: string,
  latitude: number,
  longitude: number,
  deps: ServiceDeps = {},
): Promise<WeatherTrendResponse> {
  const roundedLat = Math.round(latitude * 100) / 100;
  const roundedLon = Math.round(longitude * 100) / 100;
  const cache = deps.cache ?? sharedApiCache;
  const baseSource = {
    name: 'Open-Meteo Historical Weather API',
    dataset: 'ERA5 / ERA5-Land reanalysis archive',
    url: 'https://open-meteo.com/en/docs/historical-weather-api',
  };

  if (centerDate < ARCHIVE_MIN_DATE) {
    return {
      centerDate,
      latitude: roundedLat,
      longitude: roundedLon,
      timeZone: 'UTC',
      dataKind: 'reanalysis-estimate',
      status: 'unavailable',
      unavailableReason: `Open-Meteo historical reanalysis coverage begins on ${ARCHIVE_MIN_DATE}.`,
      points: [],
      source: baseSource,
      cache: 'fresh-miss',
    };
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const startDate = shiftIsoDate(centerDate, -3) < ARCHIVE_MIN_DATE
    ? ARCHIVE_MIN_DATE
    : shiftIsoDate(centerDate, -3);
  const rawEnd = shiftIsoDate(centerDate, 3);
  const endDate = rawEnd > todayIso ? todayIso : rawEnd;

  const cacheKey = `weather-trend:${startDate}:${endDate}:${roundedLat}:${roundedLon}`;
  const cached = cache.get(cacheKey);
  if (cached.hit === 'fresh') {
    return { ...(cached.value as WeatherTrendResponse), cache: 'hit' };
  }

  const params = new URLSearchParams({
    latitude: String(roundedLat),
    longitude: String(roundedLon),
    start_date: startDate,
    end_date: endDate,
    daily: ['temperature_2m_mean', 'temperature_2m_max', 'temperature_2m_min', 'precipitation_sum'].join(','),
    timezone: 'auto',
  });
  const url = `https://archive-api.open-meteo.com/v1/archive?${params.toString()}`;

  try {
    const raw = await fetchJson<OpenMeteoArchiveRaw>(url, {
      serviceName: 'Open-Meteo Historical Weather API',
      fetchImpl: deps.fetchImpl,
    });

    const times = raw.daily?.time ?? [];
    const points: WeatherTrendPoint[] = times.map((d, i) => ({
      date: d,
      temperatureMeanC: numOrNull(raw.daily?.temperature_2m_mean, i),
      temperatureMaxC: numOrNull(raw.daily?.temperature_2m_max, i),
      temperatureMinC: numOrNull(raw.daily?.temperature_2m_min, i),
      precipitationMm: numOrNull(raw.daily?.precipitation_sum, i),
    }));

    const hasValues = points.some(
      (p) => p.temperatureMeanC !== null || p.temperatureMaxC !== null || p.temperatureMinC !== null,
    );

    const response: WeatherTrendResponse = {
      centerDate,
      latitude: roundedLat,
      longitude: roundedLon,
      timeZone: typeof raw.timezone === 'string' ? raw.timezone : 'UTC',
      dataKind: 'reanalysis-estimate',
      status: hasValues ? 'available' : 'unavailable',
      unavailableReason: hasValues
        ? null
        : 'No multi-day ERA5 reanalysis values were returned for this window.',
      points: hasValues ? points : [],
      source: baseSource,
      cache: 'fresh-miss',
    };

    const ttl = isHistoricalLagDate(endDate) ? env.cacheTtlRecentMs : env.cacheTtlHistoricalMs;
    cache.set(cacheKey, response, ttl);
    return response;
  } catch (err) {
    if (cached.hit === 'stale') {
      return { ...(cached.value as WeatherTrendResponse), cache: 'stale' };
    }
    throw err;
  }
}

export interface ServiceDeps {
  cache?: TtlCache<unknown>;
  fetchImpl?: typeof fetch;
}

export async function geocodeLocation(
  query: string,
  count = 5,
  deps: ServiceDeps = {},
): Promise<GeocodeResponse> {
  const cache = deps.cache ?? sharedApiCache;
  const cacheKey = `geocode:${query.toLowerCase()}:${count}`;
  const cached = cache.get(cacheKey);

  if (cached.hit === 'fresh') {
    return { ...(cached.value as GeocodeResponse), cache: 'hit' };
  }

  const params = new URLSearchParams({
    name: query,
    count: String(count),
    language: 'en',
    format: 'json',
  });
  const url = `https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`;

  try {
    const raw = await fetchJson<OpenMeteoGeocodeRaw>(url, {
      serviceName: 'Open-Meteo Geocoding API',
      fetchImpl: deps.fetchImpl,
    });

    const seenLabels = new Set<string>();
    const rawNormalized: GeocodeResult[] = (raw.results ?? [])
      .filter(
        (item) =>
          typeof item.name === 'string' &&
          typeof item.latitude === 'number' &&
          typeof item.longitude === 'number',
      )
      .map((item, idx) => {
        const parts = [item.name, item.admin1, item.country].filter(
          (p): p is string => typeof p === 'string' && p.trim().length > 0,
        );
        return {
          id: typeof item.id === 'number' ? item.id : idx,
          name: item.name ?? '',
          admin1: item.admin1 ?? null,
          country: item.country ?? null,
          countryCode: item.country_code ?? null,
          latitude: item.latitude ?? 0,
          longitude: item.longitude ?? 0,
          timeZone: typeof item.timezone === 'string' ? item.timezone : null,
          label: parts.join(', '),
        };
      });

    const results: GeocodeResult[] = [];
    for (const item of rawNormalized) {
      const key = item.label.toLowerCase();
      if (seenLabels.has(key)) continue;
      seenLabels.add(key);
      results.push(item);
    }
    // Gently float Indian matches higher in an India-first experience while preserving global results
    results.sort((a, b) => Number(b.countryCode === 'IN') - Number(a.countryCode === 'IN'));

    const response: GeocodeResponse = {
      query,
      results,
      source: {
        name: 'Open-Meteo Geocoding API',
        url: 'https://open-meteo.com/en/docs/geocoding-api',
      },
      cache: 'fresh-miss',
    };

    cache.set(cacheKey, response, env.cacheTtlRecentMs);
    return response;
  } catch (err) {
    if (cached.hit === 'stale') {
      return { ...(cached.value as GeocodeResponse), cache: 'stale' };
    }
    throw err;
  }
}

export async function getHistoricalWeather(
  date: string,
  latitude: number,
  longitude: number,
  deps: ServiceDeps = {},
): Promise<WeatherResponse> {
  const roundedLat = Math.round(latitude * 100) / 100;
  const roundedLon = Math.round(longitude * 100) / 100;
  const cache = deps.cache ?? sharedApiCache;

  const baseSource = {
    name: 'Open-Meteo Historical Weather API',
    dataset: 'ERA5 / ERA5-Land reanalysis archive',
    url: 'https://open-meteo.com/en/docs/historical-weather-api',
  };

  if (date < ARCHIVE_MIN_DATE) {
    return {
      date,
      latitude: roundedLat,
      longitude: roundedLon,
      timeZone: 'UTC',
      dataKind: 'reanalysis-estimate',
      status: 'unavailable',
      unavailableReason: `Open-Meteo historical reanalysis coverage begins on ${ARCHIVE_MIN_DATE}. No archive data is available for ${date}.`,
      metrics: null,
      notes: 'Historical weather reanalysis estimates are not available before 1940.',
      source: baseSource,
      cache: 'fresh-miss',
    };
  }

  const cacheKey = `weather:${date}:${roundedLat}:${roundedLon}`;
  const cached = cache.get(cacheKey);
  if (cached.hit === 'fresh') {
    return { ...(cached.value as WeatherResponse), cache: 'hit' };
  }

  const params = new URLSearchParams({
    latitude: String(roundedLat),
    longitude: String(roundedLon),
    start_date: date,
    end_date: date,
    daily: [
      'weather_code',
      'temperature_2m_mean',
      'temperature_2m_max',
      'temperature_2m_min',
      'precipitation_sum',
      'relative_humidity_2m_mean',
      'wind_speed_10m_max',
      'wind_direction_10m_dominant',
    ].join(','),
    timezone: 'auto',
  });
  const url = `https://archive-api.open-meteo.com/v1/archive?${params.toString()}`;

  try {
    const raw = await fetchJson<OpenMeteoArchiveRaw>(url, {
      serviceName: 'Open-Meteo Historical Weather API',
      fetchImpl: deps.fetchImpl,
    });

    const weatherCode = numOrNull(raw.daily?.weather_code);
    const windDirectionDeg = numOrNull(raw.daily?.wind_direction_10m_dominant);
    const metrics: WeatherMetrics = {
      temperatureMeanC: numOrNull(raw.daily?.temperature_2m_mean),
      temperatureMaxC: numOrNull(raw.daily?.temperature_2m_max),
      temperatureMinC: numOrNull(raw.daily?.temperature_2m_min),
      precipitationMm: numOrNull(raw.daily?.precipitation_sum),
      humidityMeanPercent: numOrNull(raw.daily?.relative_humidity_2m_mean),
      windSpeedMaxKmh: numOrNull(raw.daily?.wind_speed_10m_max),
      windDirectionDeg,
      windCompass: degreesToCompass(windDirectionDeg),
      weatherCode,
      conditionLabel: getWmoConditionLabel(weatherCode),
    };

    const hasAnyValue =
      metrics.temperatureMeanC !== null ||
      metrics.temperatureMaxC !== null ||
      metrics.temperatureMinC !== null ||
      metrics.precipitationMm !== null ||
      metrics.humidityMeanPercent !== null ||
      metrics.windSpeedMaxKmh !== null;

    const response: WeatherResponse = {
      date,
      latitude: roundedLat,
      longitude: roundedLon,
      timeZone: typeof raw.timezone === 'string' ? raw.timezone : 'UTC',
      dataKind: 'reanalysis-estimate',
      status: hasAnyValue ? 'available' : 'unavailable',
      unavailableReason: hasAnyValue
        ? null
        : isHistoricalLagDate(date)
          ? 'ERA5 reanalysis archives typically lag 2–5 days behind the current date. Try an earlier date.'
          : 'The weather archive returned no daily measurements for this date and location.',
      metrics: hasAnyValue ? metrics : null,
      notes:
        'Values are ERA5 gridded reanalysis estimates, not direct local weather-station observations.',
      source: baseSource,
      cache: 'fresh-miss',
    };

    const ttl = isHistoricalLagDate(date) ? env.cacheTtlRecentMs : env.cacheTtlHistoricalMs;
    cache.set(cacheKey, response, ttl);
    return response;
  } catch (err) {
    if (cached.hit === 'stale') {
      return { ...(cached.value as WeatherResponse), cache: 'stale' };
    }
    throw err;
  }
}
