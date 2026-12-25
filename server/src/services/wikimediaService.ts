import { env } from '../config/env.js';
import { sharedApiCache } from '../lib/cache.js';
import { fetchJson } from '../lib/httpClient.js';
import type { CacheStatus, ServiceDeps } from './openMeteoService.js';

export type HistoryCategory = 'science-tech' | 'space' | 'arts-culture' | 'world';

export interface HistoryItem {
  id: string;
  year: number | null;
  text: string;
  category: HistoryCategory;
  articleTitle: string | null;
  articleUrl: string | null;
  extract: string | null;
}

export interface WikimediaHistoryResponse {
  date: string;
  monthDay: string;
  events: HistoryItem[];
  scienceAndSpace: HistoryItem[];
  births: HistoryItem[];
  deaths: HistoryItem[];
  source: {
    name: string;
    url: string;
    license: string;
  };
  cache: CacheStatus;
}

interface WikiPageRef {
  titles?: { normalized?: string };
  extract?: string;
  content_urls?: { desktop?: { page?: string } };
}

interface WikiEntryRaw {
  text?: string;
  year?: number;
  pages?: WikiPageRef[];
}

interface WikimediaOnThisDayRaw {
  selected?: WikiEntryRaw[];
  events?: WikiEntryRaw[];
  births?: WikiEntryRaw[];
  deaths?: WikiEntryRaw[];
}

const SPACE_PATTERN =
  /\b(nasa|space|planet|moon|lunar|solar|eclipse|rocket|satellite|astronaut|cosmonaut|orbit|telescope|mars|venus|jupiter|saturn|comet|galaxy|apollo|voyager|hubble|iss|starship)\b/i;
const SCIENCE_PATTERN =
  /\b(scien|physics|chemist|biology|medicine|vaccine|computer|internet|software|patent|electric|nuclear|genome|dna|invent|discovered|nobel|university|telescope|quantum|theorem|telecom|radio|flight|aviation)\b/i;
const ARTS_PATTERN =
  /\b(film|movie|music|album|song|novel|book|author|poet|painter|artist|symphony|opera|theatre|theater|concert|festival|award|actor|actress|singer|composer|band|tv|television|broadcast|game)\b/i;

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

function buildWikipediaDateUrl(month: string, day: string): string {
  const monthName = MONTH_NAMES[Number(month) - 1] ?? 'January';
  return `https://en.wikipedia.org/wiki/${monthName}_${Number(day)}`;
}

function classifyHistoryCategory(text: string): HistoryCategory {
  if (SPACE_PATTERN.test(text)) return 'space';
  if (SCIENCE_PATTERN.test(text)) return 'science-tech';
  if (ARTS_PATTERN.test(text)) return 'arts-culture';
  return 'world';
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

function normalizeEntries(raw: WikiEntryRaw[] | undefined, prefix: string, limit: number): HistoryItem[] {
  if (!Array.isArray(raw)) return [];
  const items: HistoryItem[] = [];

  for (let i = 0; i < raw.length && items.length < limit; i++) {
    const entry = raw[i];
    const text = entry?.text?.trim();
    if (!text) continue;

    const primaryPage = entry?.pages?.[0];
    const articleTitle = primaryPage?.titles?.normalized?.trim() ?? null;
    const articleUrl = safeHttpsUrl(primaryPage?.content_urls?.desktop?.page);
    const rawExtract = primaryPage?.extract?.trim() ?? null;
    const extract = rawExtract
      ? rawExtract.length > 220
        ? `${rawExtract.slice(0, 219).trimEnd()}…`
        : rawExtract
      : null;

    items.push({
      id: `${prefix}-${entry?.year ?? 'na'}-${i}`,
      year: typeof entry?.year === 'number' && Number.isFinite(entry.year) ? entry.year : null,
      text,
      category: classifyHistoryCategory(text),
      articleTitle,
      articleUrl,
      extract,
    });
  }

  return items;
}

export async function getOnThisDayHistory(
  date: string,
  deps: ServiceDeps = {},
): Promise<WikimediaHistoryResponse> {
  const month = date.slice(5, 7);
  const day = date.slice(8, 10);
  const monthDay = `${month}/${day}`;

  const cache = deps.cache ?? sharedApiCache;
  const cacheKey = `wikimedia:${month}-${day}`;
  const cached = cache.get(cacheKey);
  if (cached.hit === 'fresh') {
    return { ...(cached.value as WikimediaHistoryResponse), cache: 'hit' };
  }

  const url = `https://api.wikimedia.org/feed/v1/wikipedia/en/onthisday/all/${month}/${day}`;

  try {
    const raw = await fetchJson<WikimediaOnThisDayRaw>(url, {
      serviceName: 'Wikimedia On This Day API',
      headers: {
        'User-Agent': env.wikimediaUserAgent,
      },
      fetchImpl: deps.fetchImpl,
    });

    // Combine curated selected items with events, avoiding duplicate texts
    const combinedRaw = [...(raw.selected ?? []), ...(raw.events ?? [])];
    const seen = new Set<string>();
    const dedupedRaw = combinedRaw.filter((entry) => {
      const key = entry.text?.trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    const allEvents = normalizeEntries(dedupedRaw, 'evt', 40);
    const events = allEvents.slice(0, 18);
    const scienceAndSpace = allEvents
      .filter((e) => e.category === 'space' || e.category === 'science-tech')
      .slice(0, 16);
    const births = normalizeEntries(raw.births, 'birth', 14);
    const deaths = normalizeEntries(raw.deaths, 'death', 14);

    const response: WikimediaHistoryResponse = {
      date,
      monthDay,
      events,
      scienceAndSpace,
      births,
      deaths,
      source: {
        name: 'Wikimedia / Wikipedia On This Day',
        url: buildWikipediaDateUrl(month, day),
        license: 'CC BY-SA 4.0',
      },
      cache: 'fresh-miss',
    };

    cache.set(cacheKey, response, env.cacheTtlHistoricalMs);
    return response;
  } catch (err) {
    if (cached.hit === 'stale') {
      return { ...(cached.value as WikimediaHistoryResponse), cache: 'stale' };
    }
    throw err;
  }
}
