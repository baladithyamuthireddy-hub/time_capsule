import { env } from '../config/env.js';
import { sharedApiCache } from '../lib/cache.js';
import { fetchJson } from '../lib/httpClient.js';
import type { CacheStatus, ServiceDeps } from './openMeteoService.js';

export interface WikiImageResponse {
  title: string;
  imageUrl: string | null;
  pageUrl: string;
  description: string | null;
  extract: string | null;
  attribution: string;
  cache: CacheStatus;
}

interface WikiRestSummaryRaw {
  title?: string;
  description?: string;
  extract?: string;
  thumbnail?: { source?: string; width?: number; height?: number };
  originalimage?: { source?: string; width?: number; height?: number };
  content_urls?: { desktop?: { page?: string } };
}

function safeHttpsUrl(raw: string | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Fetches a legally licensed Wikimedia / Wikipedia page thumbnail and short summary.
 * Only allows safe page titles (alphanumeric, spaces, hyphens, underscores, parentheses, apostrophes).
 */
export async function getWikiImage(
  rawTitle: string,
  deps: ServiceDeps = {},
): Promise<WikiImageResponse> {
  const cleanTitle = rawTitle.trim().replaceAll(' ', '_');
  const cache = deps.cache ?? sharedApiCache;
  const cacheKey = `wiki-img-v2:${cleanTitle.toLowerCase()}`;
  const cached = cache.get(cacheKey);
  if (cached.hit === 'fresh') {
    return { ...(cached.value as WikiImageResponse), cache: 'hit' };
  }

  const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cleanTitle)}`;

  try {
    const raw = await fetchJson<WikiRestSummaryRaw>(url, {
      serviceName: 'Wikipedia REST Summary API',
      headers: { 'User-Agent': env.wikimediaUserAgent },
      fetchImpl: deps.fetchImpl,
      retries: 1,
    });

    // Use the exact Wikimedia-issued URLs (arbitrary width rewrites return HTTP 400 on thumb.wikimedia.org).
    // Prefer originalimage when reasonably sized (<= 1400px wide) for crisp cards, else exact REST thumbnail.
    const originalUrl = safeHttpsUrl(raw.originalimage?.source);
    const originalWidth = raw.originalimage?.width ?? 0;
    const rawThumb = safeHttpsUrl(raw.thumbnail?.source);
    const chosenImageUrl =
      originalUrl && originalWidth > 0 && originalWidth <= 1400
        ? originalUrl
        : (rawThumb ?? originalUrl);

    const response: WikiImageResponse = {
      title: raw.title ?? rawTitle.replaceAll('_', ' '),
      imageUrl: chosenImageUrl,
      pageUrl:
        safeHttpsUrl(raw.content_urls?.desktop?.page) ??
        `https://en.wikipedia.org/wiki/${encodeURIComponent(cleanTitle)}`,
      description: raw.description ?? null,
      extract: raw.extract ? raw.extract.slice(0, 260) : null,
      attribution: 'Wikimedia Commons / Wikipedia (see page for exact license)',
      cache: 'fresh-miss',
    };

    cache.set(cacheKey, response, 7 * 86_400_000);
    return response;
  } catch (err) {
    if (cached.hit === 'stale') {
      return { ...(cached.value as WikiImageResponse), cache: 'stale' };
    }
    throw err;
  }
}
