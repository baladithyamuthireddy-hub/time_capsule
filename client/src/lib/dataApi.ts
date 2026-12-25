import type {
  BirthdayDiscoveryResponse,
  GeocodeResponse,
  MusicResponse,
  NasaResponse,
  UsgsResponse,
  WeatherResponse,
  WeatherTrendResponse,
  WikiImageResponse,
  WikimediaHistoryResponse,
  YearProfileResponse,
} from '../types/data';

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;
const API_BASE_URL = rawBaseUrl ? rawBaseUrl.replace(/\/+$/, '') : '';
const REQUEST_TIMEOUT_MS = 12000;

interface ApiErrorPayload {
  error?: {
    message?: string;
  };
}

async function requestJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const forwardAbort = () => controller.abort();
  signal?.addEventListener('abort', forwardAbort);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    if (!response.ok) {
      let message = `Request failed with status ${response.status}.`;
      try {
        const body = (await response.json()) as ApiErrorPayload;
        if (body.error?.message) {
          message = body.error.message;
        }
      } catch {
        // Keep HTTP status message
      }
      throw new Error(message);
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      if (signal?.aborted) {
        throw err;
      }
      throw new Error('Request timed out. The upstream data source may be busy.');
    }
    if (err instanceof TypeError) {
      throw new Error('Unable to reach the TIME CAPSULE API server.');
    }
    throw err instanceof Error ? err : new Error('Unexpected error loading data.');
  } finally {
    window.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', forwardAbort);
  }
}

export function fetchGeocode(
  query: string,
  signal?: AbortSignal,
  count = 6,
): Promise<GeocodeResponse> {
  const params = new URLSearchParams({ q: query, count: String(count) });
  return requestJson<GeocodeResponse>(`/api/v1/geocode?${params.toString()}`, signal);
}

export function fetchMusicForYear(year: number, signal?: AbortSignal): Promise<MusicResponse> {
  const params = new URLSearchParams({ year: String(year) });
  return requestJson<MusicResponse>(`/api/v1/music?${params.toString()}`, signal);
}

export function fetchHistoricalWeather(
  date: string,
  lat: number,
  lon: number,
  signal?: AbortSignal,
): Promise<WeatherResponse> {
  const params = new URLSearchParams({
    date,
    lat: String(lat),
    lon: String(lon),
  });
  return requestJson<WeatherResponse>(`/api/v1/weather?${params.toString()}`, signal);
}

export function fetchWeatherTrend(
  date: string,
  lat: number,
  lon: number,
  signal?: AbortSignal,
): Promise<WeatherTrendResponse> {
  const params = new URLSearchParams({
    date,
    lat: String(lat),
    lon: String(lon),
  });
  return requestJson<WeatherTrendResponse>(`/api/v1/weather-trend?${params.toString()}`, signal);
}

export function fetchNasaData(date: string, signal?: AbortSignal): Promise<NasaResponse> {
  const params = new URLSearchParams({ date });
  return requestJson<NasaResponse>(`/api/v1/nasa?${params.toString()}`, signal);
}

export function fetchBirthdayDiscovery(
  date: string,
  signal?: AbortSignal,
): Promise<BirthdayDiscoveryResponse> {
  const params = new URLSearchParams({ date });
  return requestJson<BirthdayDiscoveryResponse>(
    `/api/v1/birthday-discovery?${params.toString()}`,
    signal,
  );
}

export function fetchYearProfile(
  date: string,
  signal?: AbortSignal,
): Promise<YearProfileResponse> {
  const params = new URLSearchParams({ date });
  return requestJson<YearProfileResponse>(`/api/v1/year-profile?${params.toString()}`, signal);
}

export function fetchWikiImage(
  title: string,
  signal?: AbortSignal,
): Promise<WikiImageResponse> {
  const params = new URLSearchParams({ title });
  return requestJson<WikiImageResponse>(`/api/v1/wiki-image?${params.toString()}`, signal);
}

export function fetchOnThisDay(
  date: string,
  signal?: AbortSignal,
): Promise<WikimediaHistoryResponse> {
  const params = new URLSearchParams({ date });
  return requestJson<WikimediaHistoryResponse>(`/api/v1/history?${params.toString()}`, signal);
}

export function fetchEarthquakes(
  date: string,
  options?: { lat?: number; lon?: number; radiusKm?: number; minMagnitude?: number },
  signal?: AbortSignal,
): Promise<UsgsResponse> {
  const params = new URLSearchParams({ date });
  if (options?.lat !== undefined && options?.lon !== undefined) {
    params.set('lat', String(options.lat));
    params.set('lon', String(options.lon));
    if (options.radiusKm !== undefined) params.set('radiusKm', String(options.radiusKm));
  }
  if (options?.minMagnitude !== undefined) {
    params.set('minMagnitude', String(options.minMagnitude));
  }
  return requestJson<UsgsResponse>(`/api/v1/earthquakes?${params.toString()}`, signal);
}
