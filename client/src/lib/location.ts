import type { CityPreset, LocationResolution } from '../types/astronomy.ts';

export const CITY_PRESETS: readonly CityPreset[] = [
  {
    id: 'mumbai',
    label: 'Mumbai, India',
    latitude: 19.076,
    longitude: 72.8777,
    timeZone: 'Asia/Kolkata',
    aliases: ['mumbai', 'mumbai, india', 'bombay'],
  },
  {
    id: 'new-delhi',
    label: 'New Delhi, India',
    latitude: 28.6139,
    longitude: 77.209,
    timeZone: 'Asia/Kolkata',
    aliases: ['new delhi', 'delhi', 'new delhi, india', 'delhi, india'],
  },
  {
    id: 'london',
    label: 'London, UK',
    latitude: 51.5072,
    longitude: -0.1276,
    timeZone: 'Europe/London',
    aliases: ['london', 'london, uk', 'london, united kingdom'],
  },
  {
    id: 'new-york',
    label: 'New York, USA',
    latitude: 40.7128,
    longitude: -74.006,
    timeZone: 'America/New_York',
    aliases: ['new york', 'nyc', 'new york, usa', 'new york city'],
  },
  {
    id: 'san-francisco',
    label: 'San Francisco, USA',
    latitude: 37.7749,
    longitude: -122.4194,
    timeZone: 'America/Los_Angeles',
    aliases: ['san francisco', 'sf', 'san francisco, usa'],
  },
  {
    id: 'tokyo',
    label: 'Tokyo, Japan',
    latitude: 35.6762,
    longitude: 139.6503,
    timeZone: 'Asia/Tokyo',
    aliases: ['tokyo', 'tokyo, japan'],
  },
  {
    id: 'sydney',
    label: 'Sydney, Australia',
    latitude: -33.8688,
    longitude: 151.2093,
    timeZone: 'Australia/Sydney',
    aliases: ['sydney', 'sydney, australia'],
  },
  {
    id: 'paris',
    label: 'Paris, France',
    latitude: 48.8566,
    longitude: 2.3522,
    timeZone: 'Europe/Paris',
    aliases: ['paris', 'paris, france'],
  },
  {
    id: 'cairo',
    label: 'Cairo, Egypt',
    latitude: 30.0444,
    longitude: 31.2357,
    timeZone: 'Africa/Cairo',
    aliases: ['cairo', 'cairo, egypt'],
  },
  {
    id: 'sao-paulo',
    label: 'São Paulo, Brazil',
    latitude: -23.5505,
    longitude: -46.6333,
    timeZone: 'America/Sao_Paulo',
    aliases: ['sao paulo', 'são paulo', 'sao paulo, brazil', 'são paulo, brazil'],
  },
  {
    id: 'singapore',
    label: 'Singapore',
    latitude: 1.3521,
    longitude: 103.8198,
    timeZone: 'Asia/Singapore',
    aliases: ['singapore'],
  },
  {
    id: 'reykjavik',
    label: 'Reykjavik, Iceland',
    latitude: 64.1466,
    longitude: -21.9426,
    timeZone: 'Atlantic/Reykjavik',
    aliases: ['reykjavik', 'reykjavík', 'reykjavik, iceland'],
  },
];

// Matches e.g. "19.076, 72.8777", "40.71° N, 74.00° W", "-33.8688 151.2093"
const COORD_PAIR_PATTERN =
  /^\s*([+-]?\d{1,2}(?:\.\d+)?)\s*°?\s*([NSns])?\s*[,\s]\s*([+-]?\d{1,3}(?:\.\d+)?)\s*°?\s*([EWew])?\s*$/;

export function formatCoordinates(latitude: number, longitude: number): string {
  const latDir = latitude >= 0 ? 'N' : 'S';
  const lonDir = longitude >= 0 ? 'E' : 'W';
  return `${Math.abs(latitude).toFixed(2)}° ${latDir}, ${Math.abs(longitude).toFixed(2)}° ${lonDir}`;
}

export function resolveLocationInput(rawInput: string | null | undefined): LocationResolution {
  const trimmed = (rawInput ?? '').trim();
  if (trimmed.length === 0) {
    return { status: 'empty' };
  }

  const normalized = trimmed.toLowerCase().replace(/\s+/g, ' ');
  const presetMatch = CITY_PRESETS.find(
    (preset) => preset.label.toLowerCase() === normalized || preset.aliases.includes(normalized),
  );

  if (presetMatch) {
    return {
      status: 'resolved',
      location: {
        label: presetMatch.label,
        latitude: presetMatch.latitude,
        longitude: presetMatch.longitude,
        source: 'preset',
        timeZone: presetMatch.timeZone,
      },
    };
  }

  const coordMatch = COORD_PAIR_PATTERN.exec(trimmed);
  if (coordMatch) {
    const rawLat = Number(coordMatch[1]);
    const latHem = coordMatch[2]?.toUpperCase();
    const rawLon = Number(coordMatch[3]);
    const lonHem = coordMatch[4]?.toUpperCase();

    const latitude = latHem === 'S' ? -Math.abs(rawLat) : latHem === 'N' ? Math.abs(rawLat) : rawLat;
    const longitude = lonHem === 'W' ? -Math.abs(rawLon) : lonHem === 'E' ? Math.abs(rawLon) : rawLon;

    if (
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180
    ) {
      return {
        status: 'resolved',
        location: {
          label: formatCoordinates(latitude, longitude),
          latitude,
          longitude,
          source: 'coordinates',
          timeZone: null,
        },
      };
    }

    return {
      status: 'unrecognized',
      query: trimmed,
      message: 'Coordinates must be latitude -90 to 90 and longitude -180 to 180.',
    };
  }

  return {
    status: 'unrecognized',
    query: trimmed,
    message:
      'Enter decimal coordinates (e.g. 19.07, 72.87) or pick a preset city below to calculate sunrise, sunset, moonrise, and moonset. Live geocoding arrives in a later stage.',
  };
}

/**
 * Returns the UTC timestamp corresponding to 00:00:00 on the given calendar date
 * in the specified IANA timezone (or 00:00:00 UTC when no timezone is provided).
 */
export function getLocalDayStartUtc(isoDate: string, timeZone: string | null): Date {
  const parts = isoDate.split('-');
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);

  const utcMidnight = new Date(Date.UTC(year, month - 1, day, 0, 0, 0));
  if (!timeZone) {
    return utcMidnight;
  }

  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    const map = Object.fromEntries(
      formatter.formatToParts(utcMidnight).map((part) => [part.type, part.value]),
    );
    const localHour = map.hour === '24' ? 0 : Number(map.hour);
    const representedAsUtc = Date.UTC(
      Number(map.year),
      Number(map.month) - 1,
      Number(map.day),
      localHour,
      Number(map.minute),
      Number(map.second),
    );
    const offsetMs = representedAsUtc - utcMidnight.getTime();
    return new Date(utcMidnight.getTime() - offsetMs);
  } catch {
    return utcMidnight;
  }
}

export function formatEventTime(isoString: string, timeZone: string | null): string {
  const date = new Date(isoString);
  const zone = timeZone ?? 'UTC';
  try {
    const formatted = new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: zone,
      timeZoneName: 'short',
    }).format(date);
    return formatted;
  } catch {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: 'UTC',
      timeZoneName: 'short',
    }).format(date);
  }
}

export function formatUtcDateTime(isoString: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
    timeZoneName: 'short',
  }).format(date);
}

export function formatUtcShortDate(isoString: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
