import { env } from '../config/env.js';
import { sharedApiCache } from '../lib/cache.js';
import { fetchJson } from '../lib/httpClient.js';
import type { CacheStatus, ServiceDeps } from './openMeteoService.js';

export interface EarthquakeItem {
  id: string;
  magnitude: number | null;
  place: string;
  depthKm: number | null;
  latitude: number | null;
  longitude: number | null;
  timestampIso: string | null;
  tsunami: boolean;
  url: string | null;
}

export interface UsgsResponse {
  date: string;
  mode: 'global' | 'nearby';
  filter: {
    minMagnitude: number;
    latitude: number | null;
    longitude: number | null;
    radiusKm: number | null;
  };
  totalCount: number;
  items: EarthquakeItem[];
  note: string;
  source: {
    name: string;
    url: string;
  };
  cache: CacheStatus;
}

interface UsgsGeoJsonRaw {
  metadata?: {
    count?: number;
  };
  features?: Array<{
    id?: string;
    properties?: {
      mag?: number | null;
      place?: string | null;
      time?: number | null;
      tsunami?: number | null;
      url?: string | null;
    };
    geometry?: {
      coordinates?: [number, number, number?];
    };
  }>;
}

function safeHttpsUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export interface EarthquakeQueryOptions extends ServiceDeps {
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
  minMagnitude?: number;
}

export async function getEarthquakesForDate(
  date: string,
  options: EarthquakeQueryOptions = {},
): Promise<UsgsResponse> {
  const isNearby = options.latitude !== undefined && options.longitude !== undefined;
  const mode: 'global' | 'nearby' = isNearby ? 'nearby' : 'global';
  const minMagnitude = options.minMagnitude ?? (isNearby ? 1.5 : 4.0);
  const roundedLat = isNearby ? Math.round((options.latitude ?? 0) * 100) / 100 : null;
  const roundedLon = isNearby ? Math.round((options.longitude ?? 0) * 100) / 100 : null;
  const radiusKm = isNearby ? (options.radiusKm ?? 1000) : null;

  const cache = options.cache ?? sharedApiCache;
  const cacheKey = `usgs:${date}:${mode}:${minMagnitude}:${roundedLat ?? 'g'}:${roundedLon ?? 'g'}:${radiusKm ?? 'g'}`;
  const cached = cache.get(cacheKey);
  if (cached.hit === 'fresh') {
    return { ...(cached.value as UsgsResponse), cache: 'hit' };
  }

  const params = new URLSearchParams({
    format: 'geojson',
    starttime: `${date}T00:00:00`,
    endtime: `${date}T23:59:59`,
    minmagnitude: String(minMagnitude),
    orderby: 'magnitude',
    limit: '25',
  });

  if (isNearby && roundedLat !== null && roundedLon !== null && radiusKm !== null) {
    params.set('latitude', String(roundedLat));
    params.set('longitude', String(roundedLon));
    params.set('maxradiuskm', String(radiusKm));
  }

  const url = `https://earthquake.usgs.gov/fdsnws/event/1/query?${params.toString()}`;

  try {
    const raw = await fetchJson<UsgsGeoJsonRaw>(url, {
      serviceName: 'USGS Earthquake API',
      fetchImpl: options.fetchImpl,
    });

    const items: EarthquakeItem[] = (raw.features ?? []).map((feature, idx) => {
      const coords = feature.geometry?.coordinates;
      const lon = typeof coords?.[0] === 'number' && Number.isFinite(coords[0]) ? coords[0] : null;
      const lat = typeof coords?.[1] === 'number' && Number.isFinite(coords[1]) ? coords[1] : null;
      const depth =
        typeof coords?.[2] === 'number' && Number.isFinite(coords[2]) ? coords[2] : null;
      const timeMs = feature.properties?.time;

      return {
        id: feature.id ?? `eq-${date}-${idx}`,
        magnitude:
          typeof feature.properties?.mag === 'number' && Number.isFinite(feature.properties.mag)
            ? feature.properties.mag
            : null,
        place: feature.properties?.place?.trim() || 'Location description unavailable',
        depthKm: depth,
        latitude: lat,
        longitude: lon,
        timestampIso:
          typeof timeMs === 'number' && Number.isFinite(timeMs)
            ? new Date(timeMs).toISOString()
            : null,
        tsunami: feature.properties?.tsunami === 1,
        url: safeHttpsUrl(feature.properties?.url),
      };
    });

    const totalCount =
      typeof raw.metadata?.count === 'number' && Number.isFinite(raw.metadata.count)
        ? raw.metadata.count
        : items.length;

    const response: UsgsResponse = {
      date,
      mode,
      filter: {
        minMagnitude,
        latitude: roundedLat,
        longitude: roundedLon,
        radiusKm,
      },
      totalCount,
      items,
      note:
        'Catalog records reflect events meeting the selected date (UTC), magnitude threshold, and search radius. Historical completeness varies by era and region; missing records do not guarantee no seismic event occurred.',
      source: {
        name: 'USGS Earthquake Hazards Program (FDSN Event API)',
        url: 'https://earthquake.usgs.gov/earthquakes/search/',
      },
      cache: 'fresh-miss',
    };

    const isRecent = Date.now() - Date.parse(`${date}T00:00:00Z`) < 7 * 86_400_000;
    cache.set(cacheKey, response, isRecent ? env.cacheTtlRecentMs : env.cacheTtlHistoricalMs);
    return response;
  } catch (err) {
    if (cached.hit === 'stale') {
      return { ...(cached.value as UsgsResponse), cache: 'stale' };
    }
    throw err;
  }
}
