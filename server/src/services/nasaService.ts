import { env } from '../config/env.js';
import { sharedApiCache } from '../lib/cache.js';
import { fetchJson, UpstreamHttpError } from '../lib/httpClient.js';
import type { CacheStatus, ServiceDeps } from './openMeteoService.js';

export interface ApodItem {
  date: string;
  title: string;
  explanation: string;
  mediaType: 'image' | 'video' | 'other';
  url: string | null;
  thumbnailUrl: string | null;
  copyright: string | null;
  pageUrl: string;
}

export interface NasaMediaItem {
  nasaId: string;
  title: string;
  description: string;
  dateCreated: string | null;
  center: string | null;
  previewUrl: string | null;
  itemUrl: string;
}

export interface NasaResponse {
  date: string;
  apod: ApodItem | null;
  apodNotice: string | null;
  media: NasaMediaItem[];
  mediaNotice: string | null;
  source: {
    name: string;
    apodUrl: string;
    libraryUrl: string;
  };
  cache: CacheStatus;
}

interface ApodRaw {
  date?: string;
  title?: string;
  explanation?: string;
  media_type?: string;
  url?: string;
  thumbnail_url?: string;
  copyright?: string;
}

interface NasaSearchRaw {
  collection?: {
    items?: Array<{
      data?: Array<{
        nasa_id?: string;
        title?: string;
        description?: string;
        date_created?: string;
        center?: string;
      }>;
      links?: Array<{
        href?: string;
        rel?: string;
        render?: string;
      }>;
    }>;
  };
}

const APOD_START_DATE = '1995-06-16';

function safeHttpsUrl(raw: string | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function buildApodPageUrl(isoDate: string): string {
  // Format: https://apod.nasa.gov/apod/apYYMMDD.html
  const clean = isoDate.replaceAll('-', '').slice(2);
  return `https://apod.nasa.gov/apod/ap${clean}.html`;
}

function truncateText(value: string, maxLen: number): string {
  const clean = value.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

export async function getNasaSpaceData(date: string, deps: ServiceDeps = {}): Promise<NasaResponse> {
  const cache = deps.cache ?? sharedApiCache;
  const cacheKey = `nasa:${date}`;
  const cached = cache.get(cacheKey);
  if (cached.hit === 'fresh') {
    return { ...(cached.value as NasaResponse), cache: 'hit' };
  }

  const year = Number(date.slice(0, 4));

  // 1. APOD (available since 1995-06-16)
  const apodPromise = (async (): Promise<{ item: ApodItem | null; notice: string | null }> => {
    if (date < APOD_START_DATE) {
      return {
        item: null,
        notice: `NASA Astronomy Picture of the Day began on ${APOD_START_DATE}. Showing NASA archive imagery from around ${year} instead.`,
      };
    }

    const params = new URLSearchParams({
      date,
      thumbs: 'true',
      api_key: env.nasaApiKey,
    });
    const apodUrl = `https://api.nasa.gov/planetary/apod?${params.toString()}`;

    try {
      const raw = await fetchJson<ApodRaw>(apodUrl, {
        serviceName: 'NASA APOD API',
        fetchImpl: deps.fetchImpl,
        retries: 0,
      });

      if (raw.title && raw.explanation) {
        const mediaType =
          raw.media_type === 'image' ? 'image' : raw.media_type === 'video' ? 'video' : 'other';
        return {
          item: {
            date: raw.date ?? date,
            title: raw.title,
            explanation: raw.explanation,
            mediaType,
            url: safeHttpsUrl(raw.url),
            thumbnailUrl: safeHttpsUrl(raw.thumbnail_url),
            copyright: raw.copyright ? raw.copyright.trim() : null,
            pageUrl: buildApodPageUrl(raw.date ?? date),
          },
          notice: null,
        };
      }
      return {
        item: null,
        notice: 'NASA did not return an Astronomy Picture of the Day entry for this date.',
      };
    } catch (err) {
      if (err instanceof UpstreamHttpError && err.kind === 'rate_limited') {
        return {
          item: null,
          notice:
            'NASA APOD API rate limit reached (DEMO_KEY has low hourly quotas). Configure NASA_API_KEY on the server for higher limits.',
        };
      }
      return {
        item: null,
        notice:
          'NASA APOD is temporarily unavailable for this date. Archive imagery is shown below when available.',
      };
    }
  })();

  // 2. NASA Image & Video Library (mission & year imagery — no API key required)
  const libraryPromise = (async (): Promise<{ items: NasaMediaItem[]; notice: string | null }> => {
    const startYear = Math.max(1958, year);
    const endYear = Math.min(new Date().getUTCFullYear(), year);

    const searchLibrary = async (query: string): Promise<NasaMediaItem[]> => {
      const params = new URLSearchParams({
        q: query,
        media_type: 'image',
        year_start: String(startYear),
        year_end: String(endYear),
        page_size: '6',
      });
      const searchUrl = `https://images-api.nasa.gov/search?${params.toString()}`;
      const raw = await fetchJson<NasaSearchRaw>(searchUrl, {
        serviceName: 'NASA Image and Video Library',
        fetchImpl: deps.fetchImpl,
      });

      return (raw.collection?.items ?? [])
        .slice(0, 6)
        .map((item) => {
          const meta = item.data?.[0];
          const nasaId = meta?.nasa_id?.trim();
          const title = meta?.title?.trim();
          if (!nasaId || !title) return null;

          const preview = item.links?.find((l) => l.rel === 'preview' && l.render === 'image')?.href;
          return {
            nasaId,
            title,
            description: truncateText(meta?.description ?? '', 220),
            dateCreated: meta?.date_created ?? null,
            center: meta?.center ?? null,
            previewUrl: safeHttpsUrl(preview),
            itemUrl: `https://images.nasa.gov/details/${encodeURIComponent(nasaId)}`,
          } satisfies NasaMediaItem;
        })
        .filter((entry): entry is NasaMediaItem => entry !== null);
    };

    try {
      let parsed = await searchLibrary('galaxy');
      if (parsed.length === 0) {
        parsed = await searchLibrary('space');
      }

      return {
        items: parsed,
        notice:
          parsed.length === 0
            ? `No NASA Image Library records matched the year ${year} for this query.`
            : null,
      };
    } catch {
      return {
        items: [],
        notice: 'NASA Image and Video Library is temporarily unavailable.',
      };
    }
  })();

  const [apodResult, libraryResult] = await Promise.all([apodPromise, libraryPromise]);
  const apod = apodResult.item;
  const apodNotice = apodResult.notice;
  const media = libraryResult.items;
  const mediaNotice = libraryResult.notice;

  // If BOTH upstream NASA sources failed completely and we have stale cache, serve stale
  if (!apod && media.length === 0 && cached.hit === 'stale') {
    return { ...(cached.value as NasaResponse), cache: 'stale' };
  }

  // If both completely failed with upstream errors (not pre-1995/empty), surface clean error
  if (!apod && media.length === 0 && apodNotice?.includes('temporarily unavailable') && mediaNotice?.includes('temporarily unavailable')) {
    throw new UpstreamHttpError('NASA APIs', 'network', 'Both NASA APOD and Image Library are currently unavailable.');
  }

  const response: NasaResponse = {
    date,
    apod,
    apodNotice,
    media,
    mediaNotice,
    source: {
      name: 'NASA Open APIs & Image Library',
      apodUrl: 'https://apod.nasa.gov/apod/',
      libraryUrl: 'https://images.nasa.gov/',
    },
    cache: 'fresh-miss',
  };

  // Cache shorter when APOD was rate-limited so recovery happens promptly
  const ttl =
    apodNotice?.includes('rate limit') || mediaNotice?.includes('temporarily unavailable')
      ? env.cacheTtlRecentMs
      : env.cacheTtlHistoricalMs;
  cache.set(cacheKey, response, ttl);
  return response;
}
