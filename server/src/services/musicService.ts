import { env } from '../config/env.js';
import { sharedApiCache } from '../lib/cache.js';
import { fetchJson } from '../lib/httpClient.js';
import type { CacheStatus, ServiceDeps } from './openMeteoService.js';

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  album: string | null;
  releaseYear: number;
  region: 'India' | 'International';
  languageLabel: string;
  description: string;
  artworkUrl: string | null;
  previewUrl: string | null; // Official legal 30-second preview when provided by Apple Music / iTunes
  officialUrl: string;
  providerName: string;
}

export interface MusicResponse {
  year: number;
  indianTracks: MusicTrack[];
  internationalTracks: MusicTrack[];
  providerNote: string;
  cache: CacheStatus;
}

interface ItunesSearchResult {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  releaseDate?: string;
  artworkUrl100?: string;
  previewUrl?: string;
  trackViewUrl?: string;
  primaryGenreName?: string;
}

interface ItunesSearchRaw {
  resultCount?: number;
  results?: ItunesSearchResult[];
}

interface SeedTrackHint {
  query: string;
  country: 'IN' | 'US';
  region: 'India' | 'International';
  languageLabel: string;
  description: string;
}

// Verified iconic releases for key years (resolved live through Apple's official iTunes Search API).
const CURATED_SEEDS: Record<number, SeedTrackHint[]> = {
  2006: [
    {
      query: 'Rang De Basanti A.R. Rahman',
      country: 'IN',
      region: 'India',
      languageLabel: 'Hindi',
      description: 'Title anthem composed by A.R. Rahman for the landmark 2006 film Rang De Basanti.',
    },
    {
      query: 'Bommarillu Appudo Ippudo Devi Sri Prasad',
      country: 'IN',
      region: 'India',
      languageLabel: 'Telugu',
      description: 'Celebrated Telugu soundtrack favourite from the 2006 romantic drama Bommarillu.',
    },
    {
      query: 'Kajra Re Bunty Aur Babli',
      country: 'IN',
      region: 'India',
      languageLabel: 'Hindi',
      description: 'Iconic mid-2000s Bollywood classic featuring Alisha Chinai and Shankar-Ehsaan-Loy.',
    },
    {
      query: 'Crazy Gnarls Barkley',
      country: 'US',
      region: 'International',
      languageLabel: 'English',
      description: 'Genre-blending 2006 soul-pop hit from the duo St. Elsewhere album.',
    },
    {
      query: 'Hips Dont Lie Shakira',
      country: 'US',
      region: 'International',
      languageLabel: 'English',
      description: 'Worldwide dance-pop chart staple released in 2006 featuring Wyclef Jean.',
    },
  ],
  2004: [
    {
      query: 'Tere Liye Veer-Zaara',
      country: 'IN',
      region: 'India',
      languageLabel: 'Hindi',
      description: 'Timeless duet from Veer-Zaara celebrating classic Indian film melodies.',
    },
    {
      query: 'Yun Hi Chala Chal Swades A.R. Rahman',
      country: 'IN',
      region: 'India',
      languageLabel: 'Hindi',
      description: 'Uplifting travel ballad composed by A.R. Rahman for Swades (2004).',
    },
    {
      query: 'Varsham Mellaga Karagani Devi Sri Prasad',
      country: 'IN',
      region: 'India',
      languageLabel: 'Telugu',
      description: 'Popular Telugu melody from the 2004 film Varsham.',
    },
    {
      query: 'Mr. Brightside The Killers',
      country: 'US',
      region: 'International',
      languageLabel: 'English',
      description: 'Anthemic indie-rock classic from The Killers’ 2004 debut album Hot Fuss.',
    },
    {
      query: 'Boulevard of Broken Dreams Green Day',
      country: 'US',
      region: 'International',
      languageLabel: 'English',
      description: 'Defining rock ballad from Green Day’s 2004 album American Idiot.',
    },
  ],
  2000: [
    {
      query: 'Kaho Naa Pyaar Hai Lucky Ali',
      country: 'IN',
      region: 'India',
      languageLabel: 'Hindi',
      description: 'Signature Y2K Indian film hit starring Hrithik Roshan, defining the year 2000.',
    },
    {
      query: 'Dil Ne Yeh Kaha Hain Dil Se Dhadkan',
      country: 'IN',
      region: 'India',
      languageLabel: 'Hindi',
      description: 'One of the most beloved romantic ballads from Bollywood in 2000.',
    },
    {
      query: 'Vaseegara Minnale Harris Jayaraj',
      country: 'IN',
      region: 'India',
      languageLabel: 'Tamil',
      description: 'Beloved Tamil melody from Minnale composed by Harris Jayaraj.',
    },
    {
      query: 'Yellow Coldplay',
      country: 'US',
      region: 'International',
      languageLabel: 'English',
      description: 'Breakthrough acoustic rock single from Coldplay’s 2000 debut album Parachutes.',
    },
    {
      query: 'Its My Life Bon Jovi',
      country: 'US',
      region: 'International',
      languageLabel: 'English',
      description: 'High-energy 2000 rock anthem from the album Crush.',
    },
  ],
  1995: [
    {
      query: 'Tujhe Dekha To DDLJ',
      country: 'IN',
      region: 'India',
      languageLabel: 'Hindi',
      description: 'Unforgettable melody from Dilwale Dulhania Le Jayenge (1995), sung by Lata Mangeshkar and Kumar Sanu.',
    },
    {
      query: 'Rangeela Re Asha Bhosle A.R. Rahman',
      country: 'IN',
      region: 'India',
      languageLabel: 'Hindi',
      description: 'Energetic 1995 soundtrack classic composed by A.R. Rahman for Rangeela.',
    },
    {
      query: 'Tu Hi Re Bombay A.R. Rahman',
      country: 'IN',
      region: 'India',
      languageLabel: 'Hindi / Tamil',
      description: 'Soulful masterpiece from Mani Ratnam’s Bombay (1995).',
    },
    {
      query: 'Wonderwall Oasis',
      country: 'US',
      region: 'International',
      languageLabel: 'English',
      description: 'Defining Britpop anthem released in 1995 from (What’s the Story) Morning Glory?.',
    },
    {
      query: 'Gangstas Paradise Coolio',
      country: 'US',
      region: 'International',
      languageLabel: 'English',
      description: 'Grammy-winning 1995 hip-hop classic.',
    },
  ],
};

function safeHttps(raw: string | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
}

function upgradeItunesArtwork(url: string | undefined): string | null {
  const safe = safeHttps(url);
  if (!safe) return null;
  return safe.replace(/\/100x100bb\./, '/400x400bb.');
}

async function resolveSeedTrack(
  hint: SeedTrackHint,
  fallbackYear: number,
  deps: ServiceDeps,
): Promise<MusicTrack | null> {
  try {
    const params = new URLSearchParams({
      term: hint.query,
      entity: 'song',
      country: hint.country,
      limit: '1',
    });
    const raw = await fetchJson<ItunesSearchRaw>(
      `https://itunes.apple.com/search?${params.toString()}`,
      {
        serviceName: 'Apple iTunes Search API',
        timeoutMs: 8000,
        retries: 0,
        fetchImpl: deps.fetchImpl,
      },
    );

    const item = raw.results?.[0];
    if (!item?.trackName || !item.artistName) return null;
    const officialUrl = safeHttps(item.trackViewUrl);
    if (!officialUrl) return null;

    const releaseYearRaw = item.releaseDate ? Number(item.releaseDate.slice(0, 4)) : fallbackYear;
    return {
      id: `itunes-${item.trackId ?? `${hint.country}-${item.trackName.toLowerCase()}`}`,
      title: item.trackName,
      artist: item.artistName,
      album: item.collectionName ?? null,
      releaseYear: Number.isFinite(releaseYearRaw) && releaseYearRaw > 1900 ? releaseYearRaw : fallbackYear,
      region: hint.region,
      languageLabel: hint.languageLabel,
      description: hint.description,
      artworkUrl: upgradeItunesArtwork(item.artworkUrl100),
      previewUrl: safeHttps(item.previewUrl),
      officialUrl,
      providerName: 'Apple Music / iTunes',
    };
  } catch {
    return null;
  }
}

async function discoverByYearSearch(
  year: number,
  country: 'IN' | 'US',
  region: 'India' | 'International',
  term: string,
  limit: number,
  deps: ServiceDeps,
): Promise<MusicTrack[]> {
  try {
    const params = new URLSearchParams({
      term,
      entity: 'song',
      country,
      limit: '12',
    });
    const raw = await fetchJson<ItunesSearchRaw>(
      `https://itunes.apple.com/search?${params.toString()}`,
      {
        serviceName: 'Apple iTunes Search API',
        timeoutMs: 8000,
        retries: 0,
        fetchImpl: deps.fetchImpl,
      },
    );

    const tracks: MusicTrack[] = [];
    const seen = new Set<string>();
    for (const item of raw.results ?? []) {
      if (!item.trackName || !item.artistName) continue;
      const officialUrl = safeHttps(item.trackViewUrl);
      if (!officialUrl) continue;
      const key = `${item.trackName.toLowerCase()}|${item.artistName.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const relYear = item.releaseDate ? Number(item.releaseDate.slice(0, 4)) : year;
      tracks.push({
        id: `itunes-${item.trackId ?? key}`,
        title: item.trackName,
        artist: item.artistName,
        album: item.collectionName ?? null,
        releaseYear: Number.isFinite(relYear) && relYear > 1900 ? relYear : year,
        region,
        languageLabel: item.primaryGenreName ?? (region === 'India' ? 'Indian Music' : 'International'),
        description: `Released in ${Number.isFinite(relYear) ? relYear : year}${item.collectionName ? ` from ${item.collectionName}` : ''}.`,
        artworkUrl: upgradeItunesArtwork(item.artworkUrl100),
        previewUrl: safeHttps(item.previewUrl),
        officialUrl,
        providerName: 'Apple Music / iTunes',
      });
      if (tracks.length >= limit) break;
    }
    return tracks;
  } catch {
    return [];
  }
}

export async function getMusicForYear(
  year: number,
  deps: ServiceDeps = {},
): Promise<MusicResponse> {
  const cache = deps.cache ?? sharedApiCache;
  const cacheKey = `music-year-v1:${year}`;
  const cached = cache.get(cacheKey);
  if (cached.hit === 'fresh') {
    return { ...(cached.value as MusicResponse), cache: 'hit' };
  }

  let indianTracks: MusicTrack[] = [];
  let internationalTracks: MusicTrack[] = [];

  const seeds = CURATED_SEEDS[year];
  if (seeds && seeds.length > 0) {
    const resolved = await Promise.all(seeds.map((s) => resolveSeedTrack(s, year, deps)));
    for (const track of resolved) {
      if (!track) continue;
      if (track.region === 'India') {
        indianTracks.push(track);
      } else {
        internationalTracks.push(track);
      }
    }
  }

  // Fallback live search for any year without curated seeds (or if a seed failed)
  if (indianTracks.length === 0 || internationalTracks.length === 0) {
    const [fallbackIn, fallbackGl] = await Promise.all([
      indianTracks.length === 0
        ? discoverByYearSearch(year, 'IN', 'India', `Bollywood ${year}`, 3, deps)
        : Promise.resolve([]),
      internationalTracks.length === 0
        ? discoverByYearSearch(year, 'US', 'International', `Top Hits ${year}`, 2, deps)
        : Promise.resolve([]),
    ]);
    if (indianTracks.length === 0) indianTracks = fallbackIn;
    if (internationalTracks.length === 0) internationalTracks = fallbackGl;
  }

  const response: MusicResponse = {
    year,
    indianTracks: indianTracks.slice(0, 3),
    internationalTracks: internationalTracks.slice(0, 2),
    providerNote:
      'Audio playback uses official 30-second previews provided by Apple Music / iTunes (no copyrighted files are hosted or downloaded). Open any song link to listen in full on Apple Music.',
    cache: 'fresh-miss',
  };

  const hasAny = response.indianTracks.length > 0 || response.internationalTracks.length > 0;
  cache.set(cacheKey, response, hasAny ? 7 * 86_400_000 : env.cacheTtlRecentMs);
  return response;
}
