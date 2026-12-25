export type CacheStatus = 'fresh-miss' | 'hit' | 'stale';

export type AsyncSectionState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; message: string };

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

export interface WikiImageResponse {
  title: string;
  imageUrl: string | null;
  pageUrl: string;
  description: string | null;
  extract: string | null;
  attribution: string;
  cache: CacheStatus;
}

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
  monthDay: string;
  displayDayMonth: string;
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
  indiaPopulation: WorldPopulationSnapshot;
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
  previewUrl: string | null;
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
