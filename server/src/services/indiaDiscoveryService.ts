import { env } from '../config/env.js';
import { sharedApiCache } from '../lib/cache.js';
import { fetchJson } from '../lib/httpClient.js';
import type { CacheStatus, ServiceDeps } from './openMeteoService.js';

export type DiscoveryCategory =
  | 'independence'
  | 'space'
  | 'science-tech'
  | 'sports'
  | 'arts-culture'
  | 'national'
  | 'world';

export interface TimelineEvent {
  id: string;
  year: number | null;
  title: string;
  description: string;
  category: DiscoveryCategory;
  thumbnailUrl: string | null;
  articleUrl: string | null;
  sourceName: string;
}

export interface BirthdayPerson {
  id: string;
  name: string;
  birthYear: number | null;
  profession: string;
  fact: string;
  portraitUrl: string | null;
  articleUrl: string | null;
  sourceName: string;
  isIndian: boolean;
}

export interface CulturalObservance {
  name: string;
  kind: 'national' | 'cultural' | 'international';
  note: string;
  sourceUrl: string | null;
}

export interface SakaCalendarDate {
  day: number;
  monthName: string;
  year: number;
  formatted: string;
  isLeapYear: boolean;
}

export interface BirthdayDiscoveryResponse {
  date: string;
  monthDay: string; // MM-DD
  displayDayMonth: string; // e.g. "25 December"
  indiaEvents: TimelineEvent[];
  worldEvents: TimelineEvent[];
  indianBirthdays: BirthdayPerson[];
  internationalBirthdays: BirthdayPerson[];
  indianCulture: {
    sakaDate: SakaCalendarDate;
    observances: CulturalObservance[];
    note: string;
  };
  notes: {
    indiaEventsNotice: string | null;
    indianBirthdaysNotice: string | null;
  };
  source: {
    name: string;
    url: string;
    license: string;
  };
  cache: CacheStatus;
}

interface WikiPageThumb {
  titles?: { normalized?: string };
  description?: string;
  extract?: string;
  thumbnail?: { source?: string; width?: number; height?: number };
  originalimage?: { source?: string; width?: number; height?: number };
  content_urls?: { desktop?: { page?: string } };
}

interface WikiEntryRaw {
  text?: string;
  year?: number;
  pages?: WikiPageThumb[];
}

interface WikimediaOtdAllRaw {
  selected?: WikiEntryRaw[];
  events?: WikiEntryRaw[];
  births?: WikiEntryRaw[];
  holidays?: Array<{ text?: string; pages?: WikiPageThumb[] }>;
}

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

const SAKA_MONTHS = [
  'Chaitra',
  'Vaishakha',
  'Jyeshtha',
  'Ashadha',
  'Shravana',
  'Bhadra',
  'Ashwin',
  'Kartika',
  'Agrahayana',
  'Pausha',
  'Magha',
  'Phalguna',
] as const;

// Strictly matches India-related people/events while excluding unrelated homonyms.
const INDIA_POSITIVE_PATTERN =
  /\b(india|indian|india's|bharat|hindustan|isro|chandrayaan|mangalyaan|pslv|gslv|drdo|iisc|iit|aiims|bcci|ipl|lok sabha|rajya sabha|indian national congress|british raj|mughal|maratha|chola|maurya|gupta empire|mahatma gandhi|jawaharlal nehru|subhas chandra bose|bhagat singh|sardar patel|b\.?\s?r\.?\s?ambedkar|a\.?\s?p\.?\s?j\.?\s?abdul kalam|atal bihari vajpayee|indira gandhi|rajiv gandhi|manmohan singh|narendra modi|rabindranath tagore|c\.?\s?v\.?\s?raman|homi bhabha|vikram sarabhai|srinivasa ramanujan|satyajit ray|lata mangeshkar|sachin tendulkar|new delhi|delhi|mumbai|bombay|kolkata|calcutta|chennai|madras|bengaluru|bangalore|hyderabad|pune|ahmedabad|jaipur|lucknow|varanasi|sriharikota|kerala|maharashtra|tamil nadu|karnataka|gujarat|punjab|rajasthan|west bengal|assam|odisha|bihar|uttar pradesh|madhya pradesh|goa|bollywood|tollywood|hindi|bengali|tamil|telugu|malayalam|kannada|marathi|gujarati|punjabi|urdu|sanskrit|sarangi|sitar|tabla|bharatanatyam|kathak|padma vibhushan|padma bhushan|padma shri|bharat ratna)\b/i;

const INDIA_FALSE_POSITIVE_PATTERN =
  /\b(american indian|native american|northwest indian|indian territory|indian removal|indian ocean tsunami|indianapolis|indiana|west indies|west indian|indonesian|indo-chinese|indochina|red indian|american indians|indian wars|indian agent|indian reservation|indian nations|indian act|masque of indian|masque of)\b/i;

// Fixed Gregorian observances in India (strictly verified calendar dates; no movable lunar guesses).
const FIXED_INDIAN_OBSERVANCES: Record<string, CulturalObservance[]> = {
  '01-01': [
    {
      name: 'New Year’s Day',
      kind: 'international',
      note: 'Marks the start of the Gregorian calendar year, widely celebrated across India alongside regional new years observed on other dates.',
      sourceUrl: 'https://en.wikipedia.org/wiki/New_Year%27s_Day',
    },
  ],
  '01-12': [
    {
      name: 'National Youth Day',
      kind: 'national',
      note: 'Observed annually in India to commemorate the birth anniversary of Swami Vivekananda (born 12 January 1863).',
      sourceUrl: 'https://en.wikipedia.org/wiki/National_Youth_Day_(India)',
    },
  ],
  '01-26': [
    {
      name: 'Republic Day of India',
      kind: 'national',
      note: 'Honours the date on which the Constitution of India came into effect on 26 January 1950.',
      sourceUrl: 'https://en.wikipedia.org/wiki/Republic_Day_(India)',
    },
  ],
  '02-28': [
    {
      name: 'National Science Day',
      kind: 'national',
      note: 'Marks Sir C. V. Raman’s announcement of the Raman Effect on 28 February 1928, which earned the 1930 Nobel Prize in Physics.',
      sourceUrl: 'https://en.wikipedia.org/wiki/National_Science_Day',
    },
  ],
  '04-14': [
    {
      name: 'Ambedkar Jayanti',
      kind: 'national',
      note: 'Commemorates the birth anniversary of Dr. B. R. Ambedkar (born 14 April 1891), chief architect of the Constitution of India.',
      sourceUrl: 'https://en.wikipedia.org/wiki/Ambedkar_Jayanti',
    },
  ],
  '08-15': [
    {
      name: 'Independence Day of India',
      kind: 'national',
      note: 'Celebrates India’s independence from British rule on 15 August 1947, marked by the flag-hoisting at the Red Fort in Delhi.',
      sourceUrl: 'https://en.wikipedia.org/wiki/Independence_Day_(India)',
    },
  ],
  '08-29': [
    {
      name: 'National Sports Day',
      kind: 'national',
      note: 'Honours hockey legend Major Dhyan Chand on his birth anniversary (29 August 1905).',
      sourceUrl: 'https://en.wikipedia.org/wiki/National_Sports_Day_(India)',
    },
  ],
  '09-05': [
    {
      name: 'Teachers’ Day (India)',
      kind: 'national',
      note: 'Celebrated in honour of Dr. Sarvepalli Radhakrishnan, philosopher and second President of India (born 5 September 1888).',
      sourceUrl: 'https://en.wikipedia.org/wiki/Teachers%27_Day#India',
    },
  ],
  '10-02': [
    {
      name: 'Gandhi Jayanti',
      kind: 'national',
      note: 'National observance marking the birth anniversary of Mahatma Gandhi (born 2 October 1869), also observed worldwide as the International Day of Non-Violence.',
      sourceUrl: 'https://en.wikipedia.org/wiki/Gandhi_Jayanti',
    },
  ],
  '11-14': [
    {
      name: 'Children’s Day (Bal Diwas)',
      kind: 'national',
      note: 'Celebrated in India on the birth anniversary of Jawaharlal Nehru (born 14 November 1889), India’s first Prime Minister.',
      sourceUrl: 'https://en.wikipedia.org/wiki/Children%27s_Day#India',
    },
  ],
  '12-25': [
    {
      name: 'Christmas Day',
      kind: 'cultural',
      note: 'Public holiday observed across India and worldwide commemorating the birth of Jesus Christ.',
      sourceUrl: 'https://en.wikipedia.org/wiki/Christmas',
    },
    {
      name: 'Good Governance Day (Sushasan Diwas)',
      kind: 'national',
      note: 'Observed in India since 2014 on 25 December in honour of former Prime Minister Atal Bihari Vajpayee (born 1924).',
      sourceUrl: 'https://en.wikipedia.org/wiki/Good_Governance_Day',
    },
  ],
};

function isGregorianLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Computes the official Government of India National Calendar (Saka Era) date
 * from any Gregorian date (YYYY-MM-DD). Adopted in 1957 by the Calendar Reform Committee.
 */
export function gregorianToSakaDate(isoDate: string): SakaCalendarDate {
  const [yRaw, mRaw, dRaw] = isoDate.split('-').map(Number);
  const gYear = yRaw ?? 2000;
  const gMonth = mRaw ?? 1;
  const gDay = dRaw ?? 1;

  const isLeap = isGregorianLeapYear(gYear);
  const chaitraStartDay = isLeap ? 21 : 22;
  const chaitraStartMs = Date.UTC(gYear, 2, chaitraStartDay); // March = month index 2
  const currentMs = Date.UTC(gYear, gMonth - 1, gDay);

  let sakaYear: number;
  let dayOfSakaYear: number;
  let sakaLeap: boolean;

  if (currentMs >= chaitraStartMs) {
    sakaYear = gYear - 78;
    sakaLeap = isLeap;
    dayOfSakaYear = Math.floor((currentMs - chaitraStartMs) / 86_400_000);
  } else {
    const prevYear = gYear - 1;
    const prevLeap = isGregorianLeapYear(prevYear);
    const prevChaitraStartMs = Date.UTC(prevYear, 2, prevLeap ? 21 : 22);
    sakaYear = prevYear - 78;
    sakaLeap = prevLeap;
    dayOfSakaYear = Math.floor((currentMs - prevChaitraStartMs) / 86_400_000);
  }

  // Month lengths: Chaitra (30 normal / 31 leap), Vaishakha-Bhadra (31), Ashwin-Phalguna (30)
  const monthLengths = [
    sakaLeap ? 31 : 30,
    31,
    31,
    31,
    31,
    31,
    30,
    30,
    30,
    30,
    30,
    30,
  ];

  let remaining = dayOfSakaYear;
  let monthIndex = 0;
  while (monthIndex < 11 && remaining >= (monthLengths[monthIndex] ?? 30)) {
    remaining -= monthLengths[monthIndex] ?? 30;
    monthIndex++;
  }

  const day = remaining + 1;
  const monthName = SAKA_MONTHS[monthIndex] ?? 'Chaitra';
  return {
    day,
    monthName,
    year: sakaYear,
    formatted: `${day} ${monthName} ${sakaYear} Saka`,
    isLeapYear: sakaLeap,
  };
}

export function isIndiaRelatedText(text: string): boolean {
  if (!text) return false;
  if (INDIA_FALSE_POSITIVE_PATTERN.test(text)) {
    // Allow only if there is an unmistakable explicit Republic/subcontinent anchor
    if (!/\b(isro|india's|republic of india|prime minister of india|new delhi|mumbai|kolkata|chennai|bengaluru|chandrayaan|bharat ratna)\b/i.test(text)) {
      return false;
    }
  }
  return INDIA_POSITIVE_PATTERN.test(text);
}

function classifyDiscoveryCategory(text: string, isIndia: boolean): DiscoveryCategory {
  if (isIndia && /\b(independence|republic|partition|quit india|constitution|freedom|swaraj|mahatma gandhi|jawaharlal nehru|sardar patel)\b/i.test(text)) {
    return 'independence';
  }
  if (/\b(isro|nasa|space|rocket|satellite|lunar|moon|mars|chandrayaan|mangalyaan|apollo|orbit|astronaut|cosmonaut|pslv|gslv|hubble|voyager)\b/i.test(text)) {
    return 'space';
  }
  if (/\b(scien|discover|invent|nobel|physics|chemist|medicine|vaccine|computer|internet|software|patent|satellite|telecom|railway|aviation|dna|electric|atomic|nuclear)\b/i.test(text)) {
    return 'science-tech';
  }
  if (/\b(cricket|hockey|olympic|world cup|football|tennis|badminton|chess|medal|championship|athlete|grand slam|bcci|ipl|test match)\b/i.test(text)) {
    return 'sports';
  }
  if (/\b(film|cinema|movie|actor|actress|music|composer|singer|sarangi|sitar|novel|book|author|poet|painter|artist|award|academy|festival|opera|theatre|theater|literature)\b/i.test(text)) {
    return 'arts-culture';
  }
  return isIndia ? 'national' : 'world';
}

function scoreEventPriority(item: TimelineEvent): number {
  let score = 0;
  if (item.category === 'independence') score += 40;
  if (item.category === 'space') score += 36;
  if (item.category === 'science-tech') score += 30;
  if (item.category === 'sports') score += 26;
  if (item.category === 'arts-culture') score += 22;
  if (item.thumbnailUrl) score += 18;
  if (item.year && item.year >= 1850) score += 10;
  if (item.year && item.year >= 1947) score += 6;
  return score;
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

function pickBestWikiImage(page: WikiPageThumb | undefined): string | null {
  if (!page) return null;
  const origUrl = safeHttpsUrl(page.originalimage?.source);
  const origWidth = page.originalimage?.width ?? 0;
  const thumbUrl = safeHttpsUrl(page.thumbnail?.source);
  // Use exact Wikimedia-issued URLs (never rewrite width segments — thumb.wikimedia.org returns HTTP 400).
  if (origUrl && origWidth > 0 && origWidth <= 1200) return origUrl;
  return thumbUrl ?? origUrl;
}

const ABBREVIATIONS_RE =
  /\b(mr|mrs|ms|dr|prof|sr|jr|st|lt|gen|col|capt|maj|rev|hon|etc|vs|no|ltd|inc|co|e\.g|i\.e)\.$/i;

/**
 * Splits prose into sentences without cutting on initials or titles
 * such as "B. R. Ambedkar", "Dr. Sampurnanand", or "Jr.".
 */
function splitSentencesSafe(text: string): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const rawParts = cleaned.split(/(?<=[.!?])\s+/);
  const sentences: string[] = [];

  for (const part of rawParts) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const prev = sentences[sentences.length - 1];
    const endsWithSingleInitial = prev ? /(?:^|\s)[A-Z]\.$/.test(prev) : false;
    const endsWithAbbrev = prev ? ABBREVIATIONS_RE.test(prev) : false;
    if (prev && (endsWithSingleInitial || endsWithAbbrev)) {
      sentences[sentences.length - 1] = `${prev} ${trimmed}`;
    } else {
      sentences.push(trimmed);
    }
  }
  return sentences;
}

function trimSentences(text: string, maxSentences = 2, maxChars = 240): string {
  const sentences = splitSentencesSafe(text);
  const joined = sentences.slice(0, maxSentences).join(' ');
  return joined.length > maxChars ? `${joined.slice(0, maxChars - 1).trimEnd()}…` : joined;
}

function extractDistinctiveWords(text: string): Set<string> {
  const stop = new Set([
    'india',
    'indian',
    'during',
    'against',
    'between',
    'through',
    'before',
    'after',
    'people',
    'united',
    'nations',
    'became',
    'first',
    'world',
    'years',
    'state',
    'government',
  ]);
  const words = text.toLowerCase().match(/[a-z]{5,}/g) ?? [];
  return new Set(
    words
      .map((w) => w.replace(/(?:es|s)$/, ''))
      .filter((w) => w.length >= 4 && !stop.has(w)),
  );
}

function isDuplicateEvent(existing: TimelineEvent[], candidate: TimelineEvent): boolean {
  for (const ev of existing) {
    if (ev.year !== null && ev.year === candidate.year) {
      if (ev.title.toLowerCase() === candidate.title.toLowerCase()) return true;
      const w1 = extractDistinctiveWords(`${ev.title} ${ev.description}`);
      const w2 = extractDistinctiveWords(`${candidate.title} ${candidate.description}`);
      let overlap = 0;
      for (const word of w2) {
        if (w1.has(word)) overlap++;
      }
      if (overlap >= 2) return true;
    }
  }
  return false;
}

function normalizeEvent(
  entry: WikiEntryRaw,
  prefix: string,
  index: number,
  isIndia: boolean,
): TimelineEvent | null {
  const rawText = entry.text?.trim();
  if (!rawText) return null;

  const page = entry.pages?.[0];
  const rawTitle = page?.titles?.normalized?.trim();
  // Create a concise readable title from the linked article or opening clause
  const title =
    rawTitle && rawTitle.length <= 68
      ? rawTitle
      : rawText.split(/[,;:]/)[0]!.slice(0, 72).trim();

  const descriptionSource =
    page?.extract && page.extract.length > 60 && rawText.length < 75
      ? `${rawText} ${page.extract}`
      : rawText;

  return {
    id: `${prefix}-${entry.year ?? 'na'}-${index}`,
    year: typeof entry.year === 'number' && Number.isFinite(entry.year) ? entry.year : null,
    title,
    description: trimSentences(descriptionSource, 2, 240),
    category: classifyDiscoveryCategory(`${title} ${rawText}`, isIndia),
    thumbnailUrl: pickBestWikiImage(page),
    articleUrl: safeHttpsUrl(page?.content_urls?.desktop?.page),
    sourceName: 'Wikipedia / Wikimedia On This Day',
  };
}

function scorePerson(entry: WikiEntryRaw, person: BirthdayPerson): number {
  let score = 0;
  if (person.portraitUrl) score += 35;
  const page = entry.pages?.[0];
  if (page?.extract && page.extract.length > 100) score += 15;
  if (person.birthYear && person.birthYear >= 1850) score += 10;
  if (person.birthYear && person.birthYear >= 1920) score += 8;
  // Prioritize culturally celebrated fields slightly so results stay engaging and varied
  if (/\b(prime minister|president|scientist|physicist|mathematician|astronaut|pilot|nobel|cricketer|actor|actress|singer|composer|director|author|poet|painter|olympian|champion|educator|architect|filmmaker|musician|sarangi|sitar)\b/i.test(person.profession)) {
    score += 18;
  }
  return score;
}

function normalizePerson(
  entry: WikiEntryRaw,
  index: number,
  isIndian: boolean,
): BirthdayPerson | null {
  const rawText = entry.text?.trim();
  if (!rawText) return null;

  const page = entry.pages?.[0];
  // Wikimedia format is typically "Name, short occupation (died YYYY)"
  const withoutDeath = rawText.replace(/\s*\(d(?:ied|\.)?\s*\d{4}[^)]*\)/i, '').trim();
  const commaIdx = withoutDeath.indexOf(',');
  const rawName = (commaIdx > 0 ? withoutDeath.slice(0, commaIdx) : withoutDeath).trim();
  const name =
    rawName.length >= 2 && rawName.length <= 64
      ? rawName
      : (page?.titles?.normalized?.trim() ?? rawName);

  if (!name || name.length < 2) return null;

  const rawProfession =
    commaIdx > 0
      ? withoutDeath.slice(commaIdx + 1).trim()
      : (page?.description?.trim() ?? 'Notable figure');
  const profession =
    rawProfession.charAt(0).toUpperCase() + rawProfession.slice(1).slice(0, 95);

  const extract = page?.extract?.trim();
  const fact = extract
    ? trimSentences(extract, 1, 165)
    : `Born on this calendar date in ${entry.year ?? 'history'}: ${profession}.`;

  return {
    id: `${isIndian ? 'in' : 'gl'}-bday-${entry.year ?? 'na'}-${index}`,
    name,
    birthYear: typeof entry.year === 'number' && Number.isFinite(entry.year) ? entry.year : null,
    profession,
    fact,
    portraitUrl: pickBestWikiImage(page),
    articleUrl: safeHttpsUrl(page?.content_urls?.desktop?.page),
    sourceName: 'Wikipedia / Wikimedia On This Day',
    isIndian,
  };
}

function extractHolidaysForIndia(
  rawHolidays: WikimediaOtdAllRaw['holidays'],
  mmDd: string,
): CulturalObservance[] {
  const list: CulturalObservance[] = [...(FIXED_INDIAN_OBSERVANCES[mmDd] ?? [])];
  const seenNames = new Set(list.map((o) => o.name.toLowerCase()));

  if (Array.isArray(rawHolidays)) {
    for (const h of rawHolidays) {
      const text = h.text?.trim();
      if (!text) continue;
      if (!/\b(india|indian|diwali|holi|pongal|onam|baisakhi|makar sankranti|ugadi|bihu|navratri|dussehra|gandhi|republic day|independence day|ambedkar|christma|new year)\b/i.test(text)) {
        continue;
      }
      // Skip Christian feast-day multi-line dumps
      if (/^christian feast day:/i.test(text)) continue;

      const shortName = text.split(/[,.(]/)[0]!.trim().slice(0, 64);
      const lower = shortName.toLowerCase();
      if (!shortName || seenNames.has(lower)) continue;
      // Avoid duplicates like "Good Governance Day" vs "Good Governance Day (Sushasan Diwas)"
      const isSubstringDup = Array.from(seenNames).some(
        (existing) =>
          existing.startsWith(lower) ||
          lower.startsWith(existing.split('(')[0]!.trim()) ||
          (lower.includes('independence day') && existing.includes('independence day')) ||
          (lower.includes('new year') && existing.includes('new year')),
      );
      if (isSubstringDup) continue;
      seenNames.add(lower);

      const page = h.pages?.[0];
      list.push({
        name: shortName,
        kind: isIndiaRelatedText(text) ? 'cultural' : 'international',
        note: trimSentences(text, 1, 160),
        sourceUrl: safeHttpsUrl(page?.content_urls?.desktop?.page),
      });
      if (list.length >= 4) break;
    }
  }

  return list.slice(0, 4);
}

/**
 * Builds the Stage 8 India-first birthday discovery dataset for any ISO date.
 * Matches exact calendar day & month (MM-DD) across ALL historical years.
 */
export async function getBirthdayDiscovery(
  isoDate: string,
  deps: ServiceDeps = {},
): Promise<BirthdayDiscoveryResponse> {
  const month = isoDate.slice(5, 7);
  const day = isoDate.slice(8, 10);
  const monthDay = `${month}-${day}`;
  const monthName = MONTH_NAMES[Number(month) - 1] ?? 'January';
  const displayDayMonth = `${Number(day)} ${monthName}`;

  const cache = deps.cache ?? sharedApiCache;
  const cacheKey = `birthday-discovery-v2:${month}-${day}`;
  const cached = cache.get(cacheKey);
  if (cached.hit === 'fresh') {
    // Recompute year-specific Saka date so leap years & exact years are always accurate
    const freshVal = cached.value as BirthdayDiscoveryResponse;
    return {
      ...freshVal,
      date: isoDate,
      indianCulture: {
        ...freshVal.indianCulture,
        sakaDate: gregorianToSakaDate(isoDate),
      },
      cache: 'hit',
    };
  }

  const url = `https://api.wikimedia.org/feed/v1/wikipedia/en/onthisday/all/${month}/${day}`;

  try {
    const raw = await fetchJson<WikimediaOtdAllRaw>(url, {
      serviceName: 'Wikimedia On This Day (India-first Discovery)',
      headers: { 'User-Agent': env.wikimediaUserAgent },
      timeoutMs: 14000,
      fetchImpl: deps.fetchImpl,
      retries: 1,
    });

    // Combine curated selected + all events, strictly deduplicated
    const combinedRaw = [...(raw.selected ?? []), ...(raw.events ?? [])];
    const seenEventText = new Set<string>();
    const dedupedRawEvents: WikiEntryRaw[] = [];
    for (const entry of combinedRaw) {
      const key = entry.text?.trim().toLowerCase();
      if (!key || seenEventText.has(key)) continue;
      seenEventText.add(key);
      dedupedRawEvents.push(entry);
    }

    const indiaEventsPool: TimelineEvent[] = [];
    const worldEventsPool: TimelineEvent[] = [];
    const seenEventTitles = new Set<string>();

    for (let i = 0; i < dedupedRawEvents.length; i++) {
      const entry = dedupedRawEvents[i]!;
      const rawText = entry.text ?? '';
      const isIndia = isIndiaRelatedText(rawText);
      const normalized = normalizeEvent(entry, isIndia ? 'in-evt' : 'gl-evt', i, isIndia);
      if (!normalized) continue;

      const titleKey = `${normalized.year ?? ''}:${normalized.title.toLowerCase()}`;
      if (seenEventTitles.has(titleKey)) continue;
      seenEventTitles.add(titleKey);

      if (isIndia) {
        indiaEventsPool.push(normalized);
      } else {
        worldEventsPool.push(normalized);
      }
    }

    indiaEventsPool.sort((a, b) => scoreEventPriority(b) - scoreEventPriority(a));
    worldEventsPool.sort((a, b) => scoreEventPriority(b) - scoreEventPriority(a));

    const indiaEvents: TimelineEvent[] = [];
    for (const candidate of indiaEventsPool) {
      if (isDuplicateEvent(indiaEvents, candidate)) continue;
      indiaEvents.push(candidate);
      if (indiaEvents.length >= 5) break;
    }

    const worldEvents: TimelineEvent[] = [];
    for (const candidate of worldEventsPool) {
      if (isDuplicateEvent(worldEvents, candidate)) continue;
      worldEvents.push(candidate);
      if (worldEvents.length >= 5) break;
    }

    // Split births into Indian vs International (strictly day & month match across ANY year)
    const indianPeopleScored: Array<{ person: BirthdayPerson; score: number }> = [];
    const worldPeopleScored: Array<{ person: BirthdayPerson; score: number }> = [];
    const seenNames = new Set<string>();
    const rawBirths = Array.isArray(raw.births) ? raw.births : [];

    for (let i = 0; i < rawBirths.length; i++) {
      const entry = rawBirths[i]!;
      const text = entry.text ?? '';
      const pageDesc = entry.pages?.[0]?.description ?? '';
      const combined = `${text} ${pageDesc}`;
      const isIndian = isIndiaRelatedText(combined);
      const person = normalizePerson(entry, i, isIndian);
      if (!person) continue;

      const nameKey = person.name.toLowerCase();
      if (seenNames.has(nameKey)) continue;
      seenNames.add(nameKey);

      const score = scorePerson(entry, person);
      if (isIndian) {
        indianPeopleScored.push({ person, score });
      } else {
        worldPeopleScored.push({ person, score });
      }
    }

    indianPeopleScored.sort((a, b) => b.score - a.score);
    worldPeopleScored.sort((a, b) => b.score - a.score);

    const indianBirthdays = indianPeopleScored.slice(0, 6).map((x) => x.person);
    const internationalBirthdays = worldPeopleScored.slice(0, 6).map((x) => x.person);

    const observances = extractHolidaysForIndia(raw.holidays, monthDay);

    const response: BirthdayDiscoveryResponse = {
      date: isoDate,
      monthDay,
      displayDayMonth,
      indiaEvents,
      worldEvents,
      indianBirthdays,
      internationalBirthdays,
      indianCulture: {
        sakaDate: gregorianToSakaDate(isoDate),
        observances,
        note: 'The Saka date uses India’s official National Calendar (adopted 1957). Movable lunar festivals such as Diwali, Holi, or Eid shift each Gregorian year and are shown only when verified for the exact year.',
      },
      notes: {
        indiaEventsNotice:
          indiaEvents.length === 0
            ? `Wikimedia’s curated On This Day archive lists limited verified India-specific entries for ${displayDayMonth}. We never invent historical events to fill empty dates.`
            : null,
        indianBirthdaysNotice:
          indianBirthdays.length < 4
            ? `Only ${indianBirthdays.length} verified notable Indian ${indianBirthdays.length === 1 ? 'personality' : 'personalities'} appeared in Wikimedia’s On This Day feed for ${displayDayMonth}. We prioritise accuracy over filling extra slots.`
            : null,
      },
      source: {
        name: 'Wikimedia / Wikipedia On This Day',
        url: `https://en.wikipedia.org/wiki/${monthName}_${Number(day)}`,
        license: 'CC BY-SA 4.0',
      },
      cache: 'fresh-miss',
    };

    cache.set(cacheKey, response, env.cacheTtlHistoricalMs);
    return response;
  } catch (err) {
    if (cached.hit === 'stale') {
      const staleVal = cached.value as BirthdayDiscoveryResponse;
      return {
        ...staleVal,
        date: isoDate,
        indianCulture: {
          ...staleVal.indianCulture,
          sakaDate: gregorianToSakaDate(isoDate),
        },
        cache: 'stale',
      };
    }
    throw err;
  }
}
