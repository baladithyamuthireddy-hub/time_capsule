import { env } from '../config/env.js';
import { sharedApiCache } from '../lib/cache.js';
import { fetchJson } from '../lib/httpClient.js';
import type { CacheStatus, ServiceDeps } from './openMeteoService.js';

export interface WikipediaTopicSection {
  title: string;
  summary: string;
  highlights: string[];
  articleUrl: string;
  sourceLabel: string;
}

export interface WorldPopulationSnapshot {
  year: number;
  value: number | null;
  formattedValue: string | null;
  unavailableReason: string | null;
  sourceName: string;
  sourceUrl: string;
}

export interface FeaturedMovie {
  title: string;
  year: number;
  description: string;
  posterUrl: string | null;
  articleUrl: string;
}

export interface IndiaPopulationSnapshot {
  year: number;
  value: number | null;
  formattedValue: string | null;
  unavailableReason: string | null;
  sourceName: string;
  sourceUrl: string;
}

export interface IndiaYearProfile {
  title: string;
  articleUrl: string;
  president: string | null;
  primeMinister: string | null;
  highlights: string[];
  sourceLabel: string;
}

export interface YearProfileResponse {
  date: string;
  year: number;
  worldPopulation: WorldPopulationSnapshot;
  indiaPopulation: IndiaPopulationSnapshot;
  indiaProfile: IndiaYearProfile | null;
  worldOverview: WikipediaTopicSection | null;
  scienceAndTech: WikipediaTopicSection | null;
  featuredMovies: FeaturedMovie[];
  entertainment: {
    film: WikipediaTopicSection | null;
    music: WikipediaTopicSection | null;
    games: WikipediaTopicSection | null;
    note: string;
  };
  source: {
    wikipediaLicense: string;
    worldBankUrl: string;
  };
  cache: CacheStatus;
}

type WorldBankRaw = [unknown, Array<{ value?: number | null; date?: string }> | null];

interface WikiQueryExtractRaw {
  query?: {
    pages?: Record<
      string,
      {
        title?: string;
        missing?: string;
        extract?: string;
      }
    >;
  };
}

function cleanText(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

function extractSummaryAndHighlights(
  extract: string,
  maxHighlights = 8,
): { summary: string; highlights: string[] } {
  const lines = extract
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const summaryParts: string[] = [];
  const highlights: string[] = [];
  let seenHeading = false;

  for (const line of lines) {
    // MediaWiki explaintext headings look like "== Astronomy ==" or "=== Sub ==="
    if (/^={2,}.*={2,}$/.test(line)) {
      seenHeading = true;
      continue;
    }

    const cleaned = cleanText(line.replace(/^\*+\s*/, ''));
    if (cleaned.length < 24) continue;

    // Skip boilerplate Wikipedia list/legend/aggregator stubs
    if (/^\d{4}\s+in\s+/i.test(cleaned) && cleaned.length < 55) continue;
    if (/^this is a list of/i.test(cleaned)) continue;
    if (/aggregators of video game/i.test(cleaned) || /metacritic\s*\(mc\)/i.test(cleaned)) continue;
    if (/gamerankings\s*\(gr\)/i.test(cleaned)) continue;

    if (!seenHeading && summaryParts.length < 2) {
      summaryParts.push(cleaned);
      continue;
    }

    if (highlights.length < maxHighlights) {
      // Skip pure "List of..." or very short navigation entries
      if (cleaned.includes('may refer to:') || /^see also/i.test(cleaned)) continue;
      // Only include informative sentences/dated milestones
      if (cleaned.length >= 30 && cleaned.length <= 280) {
        highlights.push(cleaned);
      } else if (cleaned.length > 280) {
        highlights.push(`${cleaned.slice(0, 276).trimEnd()}…`);
      }
    }
  }

  // Fallback if intro was empty
  if (summaryParts.length === 0 && highlights.length > 0) {
    summaryParts.push(highlights.shift()!);
  }

  const summary = summaryParts.join(' ');
  const trimmedSummary =
    summary.length > 460 ? `${summary.slice(0, 456).trimEnd()}…` : summary;

  return { summary: trimmedSummary, highlights };
}

async function fetchCountryPopulation(
  countryCode: 'WLD' | 'IND',
  label: string,
  year: number,
  deps: ServiceDeps,
): Promise<WorldPopulationSnapshot> {
  const sourceName = `World Bank Open Data (${countryCode} · SP.POP.TOTL)`;
  const sourceUrl =
    countryCode === 'IND'
      ? 'https://data.worldbank.org/indicator/SP.POP.TOTL?locations=IN'
      : 'https://data.worldbank.org/indicator/SP.POP.TOTL';

  if (year < 1960) {
    return {
      year,
      value: null,
      formattedValue: null,
      unavailableReason: `World Bank annual ${label} population series begins in 1960. No official figure is returned for ${year}.`,
      sourceName,
      sourceUrl,
    };
  }

  try {
    const url = `https://api.worldbank.org/v2/country/${countryCode}/indicator/SP.POP.TOTL?format=json&date=${year}`;
    const raw = await fetchJson<WorldBankRaw>(url, {
      serviceName: `World Bank API (${countryCode})`,
      fetchImpl: deps.fetchImpl,
      retries: 1,
    });

    const record = Array.isArray(raw) && Array.isArray(raw[1]) ? raw[1][0] : undefined;
    const value = typeof record?.value === 'number' && Number.isFinite(record.value)
      ? Math.round(record.value)
      : null;

    if (value === null) {
      return {
        year,
        value: null,
        formattedValue: null,
        unavailableReason: `World Bank has not published a final ${label} population figure for ${year} yet.`,
        sourceName,
        sourceUrl,
      };
    }

    const billions = (value / 1_000_000_000).toFixed(2);
    const formattedValue =
      value >= 1_000_000_000
        ? `${billions} billion (${value.toLocaleString('en-US')})`
        : `${(value / 1_000_000).toFixed(1)} million (${value.toLocaleString('en-US')})`;
    return {
      year,
      value,
      formattedValue,
      unavailableReason: null,
      sourceName,
      sourceUrl,
    };
  } catch {
    return {
      year,
      value: null,
      formattedValue: null,
      unavailableReason: `World Bank ${label} population data is temporarily unavailable.`,
      sourceName,
      sourceUrl,
    };
  }
}

function formatIncumbent(raw: string | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw
    .trim()
    .replace(/\s+to\s+(\d{1,2}\s+[A-Za-z]+)\s+([A-Z])/g, ' (to $1) · $2')
    .replace(/\s+/g, ' ')
    .slice(0, 96);
  return cleaned.length > 0 ? cleaned : null;
}
async function fetchIndiaYearProfile(
  year: number,
  deps: ServiceDeps,
): Promise<IndiaYearProfile | null> {
  const pageTitle = `${year} in India`;
  const articleUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(pageTitle.replaceAll(' ', '_'))}`;

  try {
    // 1. Fetch Incubents + section list in parallel
    const incParams = new URLSearchParams({
      action: 'query',
      prop: 'extracts',
      explaintext: '1',
      exchars: '2400',
      titles: pageTitle,
      format: 'json',
      redirects: '1',
    });
    const secParams = new URLSearchParams({
      action: 'parse',
      page: pageTitle,
      prop: 'sections',
      format: 'json',
      redirects: '1',
    });

    const [incRaw, secRaw] = await Promise.all([
      fetchJson<WikiQueryExtractRaw>(
        `https://en.wikipedia.org/w/api.php?${incParams.toString()}`,
        {
          serviceName: `Wikipedia (${pageTitle})`,
          headers: { 'User-Agent': env.wikimediaUserAgent },
          fetchImpl: deps.fetchImpl,
          retries: 1,
        },
      ),
      fetchJson<{ parse?: { sections?: Array<{ index?: string; line?: string }> } }>(
        `https://en.wikipedia.org/w/api.php?${secParams.toString()}`,
        {
          serviceName: `Wikipedia (${pageTitle} sections)`,
          headers: { 'User-Agent': env.wikimediaUserAgent },
          fetchImpl: deps.fetchImpl,
          retries: 0,
        },
      ).catch(() => ({ parse: undefined })),
    ]);

    const pages = incRaw.query?.pages ? Object.values(incRaw.query.pages) : [];
    const page = pages[0];
    if (!page || page.missing !== undefined || !page.extract) {
      return null;
    }

    const extractText = page.extract;
    const presMatch = /President of India\s*[:–-]\s*([^\n(]+)/i.exec(extractText);
    const pmMatch = /Prime Minister of India\s*[:–-]\s*([^\n(]+)/i.exec(extractText);
    const president = formatIncumbent(presMatch?.[1]);
    const primeMinister = formatIncumbent(pmMatch?.[1]);

    // 2. Fetch the actual Events section wikitext so we avoid the Governors list
    const eventsSection = secRaw.parse?.sections?.find((s) =>
      /^events$/i.test((s.line ?? '').trim()),
    );
    const highlights: string[] = [];

    if (eventsSection?.index) {
      const evParams = new URLSearchParams({
        action: 'parse',
        page: pageTitle,
        section: eventsSection.index,
        prop: 'wikitext',
        format: 'json',
        redirects: '1',
      });
      const evRaw = await fetchJson<WikiParseWikitextRaw>(
        `https://en.wikipedia.org/w/api.php?${evParams.toString()}`,
        {
          serviceName: `Wikipedia (${pageTitle} events)`,
          headers: { 'User-Agent': env.wikimediaUserAgent },
          fetchImpl: deps.fetchImpl,
          retries: 0,
        },
      ).catch(() => ({ parse: undefined }));

      const wikiText = evRaw.parse?.wikitext?.['*'] ?? '';
      const lines = wikiText.split(/\r?\n/);
      const candidates: Array<{ text: string; score: number }> = [];

      for (const rawLine of lines) {
        if (!rawLine.trim().startsWith('*')) continue;
        // Strip wiki markup gently into clean prose
        let plain = rawLine
          .replace(/^\*+\s*/, '')
          .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
          .replace(/<ref[^/]*\/>/gi, '')
          .replace(/\{\{[^}]*\}\}/g, '')
          .replace(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g, '$1')
          .replace(/''+/g, '')
          .replace(/\s+/g, ' ')
          .trim();

        if (plain.length < 32 || plain.length > 260) continue;
        if (/^(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2}\s*$/i.test(plain)) {
          continue;
        }
        // Score milestones so ISRO/science/sports/cinema/national achievements lead
        let score = 0;
        if (/\b(isro|satellite|pslv|gslv|chandrayaan|mangalyaan|space|rocket|missile|nuclear|scientist|science)\b/i.test(plain)) {
          score += 35;
        }
        if (/\b(cricket|hockey|olympic|world cup|medal|chess|tennis|badminton|gold|championship)\b/i.test(plain)) {
          score += 28;
        }
        if (/\b(film|cinema|award|nobel|bharat ratna|literature|music|metro|railway|bridge|launch|inaugurat|act|parliament|bill|constitution|economy|gdp)\b/i.test(plain)) {
          score += 22;
        }
        if (/\b(terror|bomb|attack|killed|dead|deaths|murder|riot|crash|flood|earthquake)\b/i.test(plain)) {
          score -= 18;
        }
        if (plain.length >= 45 && plain.length <= 185) score += 6;
        candidates.push({ text: plain, score });
      }

      candidates.sort((a, b) => b.score - a.score);
      const seen = new Set<string>();
      for (const c of candidates) {
        const key = c.text.toLowerCase().slice(0, 48);
        if (seen.has(key)) continue;
        seen.add(key);
        highlights.push(c.text);
        if (highlights.length >= 4) break;
      }
    }

    if (!president && !primeMinister && highlights.length === 0) {
      return null;
    }

    return {
      title: page.title ?? pageTitle,
      articleUrl,
      president,
      primeMinister,
      highlights,
      sourceLabel: `Wikipedia: ${pageTitle}`,
    };
  } catch {
    return null;
  }
}

async function fetchWikipediaExtract(
  pageTitle: string,
  sourceLabel: string,
  exchars: number,
  maxHighlights: number,
  deps: ServiceDeps,
): Promise<WikipediaTopicSection | null> {
  const params = new URLSearchParams({
    action: 'query',
    prop: 'extracts',
    explaintext: '1',
    exchars: String(exchars),
    titles: pageTitle,
    format: 'json',
    redirects: '1',
  });
  const url = `https://en.wikipedia.org/w/api.php?${params.toString()}`;

  try {
    const raw = await fetchJson<WikiQueryExtractRaw>(url, {
      serviceName: `Wikipedia (${pageTitle})`,
      headers: {
        'User-Agent': env.wikimediaUserAgent,
      },
      fetchImpl: deps.fetchImpl,
      retries: 1,
    });

    const pages = raw.query?.pages ? Object.values(raw.query.pages) : [];
    const page = pages[0];
    if (!page || page.missing !== undefined || !page.extract || !page.title) {
      return null;
    }

    const { summary, highlights } = extractSummaryAndHighlights(page.extract, maxHighlights);
    if (!summary && highlights.length === 0) {
      return null;
    }

    return {
      title: page.title,
      summary,
      highlights,
      articleUrl: `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title.replaceAll(' ', '_'))}`,
      sourceLabel,
    };
  } catch {
    return null;
  }
}

interface WikiParseWikitextRaw {
  parse?: {
    wikitext?: { '*'?: string };
  };
}

interface WikiSummaryShortRaw {
  title?: string;
  description?: string;
  extract?: string;
  thumbnail?: { source?: string };
  content_urls?: { desktop?: { page?: string } };
}

function safeHttps(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Extracts documented film titles from Wikipedia's "{year} in film" lead section
 * and verifies each title against its Wikipedia REST summary before returning it.
 */
async function fetchFeaturedMovies(year: number, deps: ServiceDeps): Promise<FeaturedMovie[]> {
  try {
    const params = new URLSearchParams({
      action: 'parse',
      page: `${year} in film`,
      section: '0',
      prop: 'wikitext',
      format: 'json',
      redirects: '1',
    });
    const raw = await fetchJson<WikiParseWikitextRaw>(
      `https://en.wikipedia.org/w/api.php?${params.toString()}`,
      {
        serviceName: `Wikipedia (${year} in film lead)`,
        headers: { 'User-Agent': env.wikimediaUserAgent },
        fetchImpl: deps.fetchImpl,
        retries: 0,
      },
    );

    const wikitext = raw.parse?.wikitext?.['*'] ?? '';
    // Italicized wiki links ''[[Title]]'' or ''[[Page|Display]]'' identify film titles
    const regex = /''\[\[([^\]|#]+)(?:\|([^\]]+))?\]\]''/g;
    const candidates: string[] = [];
    const seen = new Set<string>();
    let match: RegExpExecArray | null;
    while ((match = regex.exec(wikitext)) !== null && candidates.length < 7) {
      const target = match[1]?.trim();
      if (!target) continue;
      const lower = target.toLowerCase();
      if (lower.includes('academy award') || lower.includes('golden globe') || lower.includes('bafta')) {
        continue;
      }
      if (!seen.has(lower)) {
        seen.add(lower);
        candidates.push(target);
      }
    }

    if (candidates.length === 0) return [];

    const settled = await Promise.all(
      candidates.slice(0, 6).map(async (pageTitle): Promise<FeaturedMovie | null> => {
        try {
          const summary = await fetchJson<WikiSummaryShortRaw>(
            `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(pageTitle.replaceAll(' ', '_'))}`,
            {
              serviceName: 'Wikipedia Movie Summary',
              headers: { 'User-Agent': env.wikimediaUserAgent },
              fetchImpl: deps.fetchImpl,
              retries: 0,
            },
          );
          if (!summary.title || !summary.extract) return null;
          const descCheck = `${summary.description ?? ''} ${summary.extract.slice(0, 120)}`.toLowerCase();
          if (!descCheck.includes('film') && !descCheck.includes('movie')) return null;

          const shortExtract = summary.extract.split(/(?<=[.!?])\s+/)[0] ?? summary.extract;
          return {
            title: summary.title,
            year,
            description: shortExtract.length > 180 ? `${shortExtract.slice(0, 176).trimEnd()}…` : shortExtract,
            posterUrl: safeHttps(summary.thumbnail?.source),
            articleUrl:
              safeHttps(summary.content_urls?.desktop?.page) ??
              `https://en.wikipedia.org/wiki/${encodeURIComponent(summary.title.replaceAll(' ', '_'))}`,
          };
        } catch {
          return null;
        }
      }),
    );

    const valid = settled.filter((m): m is FeaturedMovie => m !== null);
    // Prefer movies that actually have a licensed thumbnail first
    valid.sort((a, b) => Number(Boolean(b.posterUrl)) - Number(Boolean(a.posterUrl)));
    return valid.slice(0, 3);
  } catch {
    return [];
  }
}

export async function getYearProfile(
  date: string,
  deps: ServiceDeps = {},
): Promise<YearProfileResponse> {
  const year = Number(date.slice(0, 4));
  const cache = deps.cache ?? sharedApiCache;
  const cacheKey = `year-profile-v5:${year}`;
  const cached = cache.get(cacheKey);
  if (cached.hit === 'fresh') {
    return { ...(cached.value as YearProfileResponse), cache: 'hit' };
  }

  const [
    worldPopulation,
    indiaPopulation,
    indiaProfile,
    worldOverview,
    scienceAndTech,
    film,
    music,
    games,
    featuredMovies,
  ] = await Promise.all([
    fetchCountryPopulation('WLD', 'world', year, deps),
    fetchCountryPopulation('IND', 'India', year, deps),
    fetchIndiaYearProfile(year, deps),
    fetchWikipediaExtract(String(year), `Wikipedia: ${year}`, 2200, 3, deps),
    fetchWikipediaExtract(`${year} in science`, `Wikipedia: ${year} in science`, 2800, 3, deps),
    fetchWikipediaExtract(`${year} in film`, `Wikipedia: ${year} in film`, 1800, 3, deps),
    fetchWikipediaExtract(`${year} in music`, `Wikipedia: ${year} in music`, 2200, 3, deps),
    fetchWikipediaExtract(`${year} in video games`, `Wikipedia: ${year} in video games`, 2000, 3, deps),
    fetchFeaturedMovies(year, deps),
  ]);

  const response: YearProfileResponse = {
    date,
    year,
    worldPopulation,
    indiaPopulation,
    indiaProfile,
    worldOverview,
    scienceAndTech,
    featuredMovies,
    entertainment: {
      film,
      music,
      games,
      note: `Entries are summarized from Wikipedia year-in-review articles for ${year}. Documented releases and notable milestones are shown honestly—not as invented popularity rankings.`,
    },
    source: {
      wikipediaLicense: 'CC BY-SA 4.0',
      worldBankUrl: 'https://data.worldbank.org/indicator/SP.POP.TOTL',
    },
    cache: 'fresh-miss',
  };

  // Avoid caching completely empty transient failures for 24h
  const hasAny =
    worldPopulation.value !== null ||
    indiaPopulation.value !== null ||
    indiaProfile !== null ||
    worldOverview !== null ||
    scienceAndTech !== null ||
    film !== null ||
    music !== null ||
    games !== null;
  if (!hasAny && cached.hit === 'stale') {
    return { ...(cached.value as YearProfileResponse), cache: 'stale' };
  }

  cache.set(cacheKey, response, hasAny ? env.cacheTtlHistoricalMs : env.cacheTtlRecentMs);
  return response;
}
