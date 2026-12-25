import * as Astronomy from 'astronomy-engine';
import type {
  AstronomicalEvent,
  AstronomyReport,
  LocationResolution,
  MoonPhaseName,
  MoonSnapshot,
  OrbitalState,
  PlanetId,
  PlanetSnapshot,
  PolarState,
  ResolvedLocation,
  SolarDaySnapshot,
} from '../types/astronomy.ts';
import { getLocalDayStartUtc, resolveLocationInput } from './location.ts';

const AU_IN_KM = 149_597_870.7;
const MS_PER_DAY = 86_400_000;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

interface PlanetConfig {
  id: PlanetId;
  body: Astronomy.Body;
  name: string;
  symbol: string;
  color: string;
  ringOrder: number;
  isOuter: boolean;
}

const PLANET_CONFIGS: readonly PlanetConfig[] = [
  {
    id: 'mercury',
    body: Astronomy.Body.Mercury,
    name: 'Mercury',
    symbol: '☿',
    color: '#B8C1D1',
    ringOrder: 1,
    isOuter: false,
  },
  {
    id: 'venus',
    body: Astronomy.Body.Venus,
    name: 'Venus',
    symbol: '♀',
    color: '#E6CFA0',
    ringOrder: 2,
    isOuter: false,
  },
  {
    id: 'mars',
    body: Astronomy.Body.Mars,
    name: 'Mars',
    symbol: '♂',
    color: '#DF8068',
    ringOrder: 4,
    isOuter: false,
  },
  {
    id: 'jupiter',
    body: Astronomy.Body.Jupiter,
    name: 'Jupiter',
    symbol: '♃',
    color: '#D9B68C',
    ringOrder: 5,
    isOuter: true,
  },
  {
    id: 'saturn',
    body: Astronomy.Body.Saturn,
    name: 'Saturn',
    symbol: '♄',
    color: '#D9C48E',
    ringOrder: 6,
    isOuter: true,
  },
  {
    id: 'uranus',
    body: Astronomy.Body.Uranus,
    name: 'Uranus',
    symbol: '⛢',
    color: '#88C8E0',
    ringOrder: 7,
    isOuter: true,
  },
  {
    id: 'neptune',
    body: Astronomy.Body.Neptune,
    name: 'Neptune',
    symbol: '♆',
    color: '#6E95F5',
    ringOrder: 8,
    isOuter: true,
  },
];

function normalizeDegrees(deg: number): number {
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod;
}

export function parseIsoDateToUtcNoon(isoDate: string): Date {
  if (!ISO_DATE_PATTERN.test(isoDate)) {
    throw new Error(`Invalid ISO date "${isoDate}". Expected YYYY-MM-DD.`);
  }

  const parts = isoDate.split('-');
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);

  const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  if (
    Number.isNaN(date.getTime()) ||
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error(`Invalid calendar date "${isoDate}".`);
  }

  return date;
}

export function addDaysToIsoDate(isoDate: string, days: number): string {
  const base = parseIsoDateToUtcNoon(isoDate);
  const shifted = new Date(base.getTime() + days * MS_PER_DAY);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMoonPhaseName(phaseAngleDeg: number): MoonPhaseName {
  const angle = normalizeDegrees(phaseAngleDeg);
  if (angle < 11.25 || angle >= 348.75) return 'New Moon';
  if (angle < 78.75) return 'Waxing Crescent';
  if (angle < 101.25) return 'First Quarter';
  if (angle < 168.75) return 'Waxing Gibbous';
  if (angle < 191.25) return 'Full Moon';
  if (angle < 258.75) return 'Waning Gibbous';
  if (angle < 281.25) return 'Last Quarter';
  return 'Waning Crescent';
}

function getPreviousNewMoon(referenceTime: Date): Date | null {
  let cursor = new Date(referenceTime.getTime() - 30.5 * MS_PER_DAY);
  for (let attempt = 0; attempt < 3; attempt++) {
    const match = Astronomy.SearchMoonPhase(0, cursor, 35);
    if (match && match.date.getTime() <= referenceTime.getTime()) {
      // Ensure there isn't a closer New Moon between match and referenceTime
      const next = Astronomy.SearchMoonPhase(
        0,
        new Date(match.date.getTime() + 2 * MS_PER_DAY),
        35,
      );
      if (next && next.date.getTime() <= referenceTime.getTime()) {
        return next.date;
      }
      return match.date;
    }
    cursor = new Date(cursor.getTime() - 29.5 * MS_PER_DAY);
  }
  return null;
}

function formatDayLength(totalMinutes: number): string {
  const rounded = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(rounded / 60);
  const minutes = rounded % 60;
  return `${hours}h ${String(minutes).padStart(2, '0')}m`;
}

function getVisibilityEstimate(
  id: PlanetId,
  elongationDeg: number,
  magnitude: number,
  period: 'morning' | 'evening',
): string {
  const windowLabel = period === 'morning' ? 'before sunrise' : 'after sunset';
  const minElongation = id === 'mercury' ? 12 : 16;

  if (elongationDeg < minElongation) {
    return `Close to the Sun (${elongationDeg.toFixed(0)}°) — usually lost in glare (estimate)`;
  }

  if (id === 'neptune') {
    return `Best ${windowLabel} · binoculars or telescope needed (mag ${magnitude.toFixed(1)}, estimate)`;
  }

  if (id === 'uranus') {
    return `Best ${windowLabel} · binoculars usually needed (mag ${magnitude.toFixed(1)}, estimate)`;
  }

  if (elongationDeg >= 135 && magnitude <= 1.5) {
    return `Near opposition · potentially visible much of the night (estimate)`;
  }

  if (elongationDeg >= 30) {
    return `Likely observable ${windowLabel} in clear skies (estimate)`;
  }

  return `Low ${windowLabel} near the horizon (estimate)`;
}

function getHeliocentricLongitude(body: Astronomy.Body, date: Date): { lonDeg: number; distAu: number } {
  const vec = Astronomy.HelioVector(body, date);
  const ecl = Astronomy.Ecliptic(vec);
  return {
    lonDeg: normalizeDegrees(ecl.elon),
    distAu: Math.hypot(vec.x, vec.y, vec.z),
  };
}

function calculatePlanets(referenceTime: Date): PlanetSnapshot[] {
  return PLANET_CONFIGS.map((cfg) => {
    const helio = getHeliocentricLongitude(cfg.body, referenceTime);
    const illum = Astronomy.Illumination(cfg.body, referenceTime);
    const elong = Astronomy.Elongation(cfg.body, referenceTime);
    const geoVec = Astronomy.GeoVector(cfg.body, referenceTime, true);
    const eq = Astronomy.EquatorFromVector(geoVec);
    const constellation = Astronomy.Constellation(eq.ra, eq.dec);
    const visibilityPeriod: 'morning' | 'evening' =
      elong.visibility === 'morning' ? 'morning' : 'evening';

    return {
      id: cfg.id,
      name: cfg.name,
      symbol: cfg.symbol,
      color: cfg.color,
      heliocentricLonDeg: helio.lonDeg,
      helioDistanceAu: helio.distAu,
      geoDistanceAu: illum.geo_dist,
      magnitude: illum.mag,
      elongationDeg: elong.elongation,
      visibilityPeriod,
      visibilityEstimate: getVisibilityEstimate(
        cfg.id,
        elong.elongation,
        illum.mag,
        visibilityPeriod,
      ),
      constellationName: constellation.name,
      constellationSymbol: constellation.symbol,
      ringOrder: cfg.ringOrder,
      isOuter: cfg.isOuter,
    };
  });
}

function calculateMoon(
  referenceTime: Date,
  isoDate: string,
  location: ResolvedLocation | null,
): MoonSnapshot {
  const phaseAngleDeg = normalizeDegrees(Astronomy.MoonPhase(referenceTime));
  const illum = Astronomy.Illumination(Astronomy.Body.Moon, referenceTime);
  const prevNewMoon = getPreviousNewMoon(referenceTime);
  const ageDays = prevNewMoon
    ? Math.max(0, (referenceTime.getTime() - prevNewMoon.getTime()) / MS_PER_DAY)
    : (phaseAngleDeg / 360) * 29.530588;

  const nextNew = Astronomy.SearchMoonPhase(0, referenceTime, 32);
  const nextFull = Astronomy.SearchMoonPhase(180, referenceTime, 32);

  let moonriseIso: string | null = null;
  let moonsetIso: string | null = null;

  if (location) {
    const observer = new Astronomy.Observer(location.latitude, location.longitude, 0);
    const dayStart = getLocalDayStartUtc(isoDate, location.timeZone);
    const rise = Astronomy.SearchRiseSet(Astronomy.Body.Moon, observer, +1, dayStart, 1);
    const set = Astronomy.SearchRiseSet(Astronomy.Body.Moon, observer, -1, dayStart, 1);
    moonriseIso = rise ? rise.date.toISOString() : null;
    moonsetIso = set ? set.date.toISOString() : null;
  }

  return {
    phaseAngleDeg,
    phaseName: getMoonPhaseName(phaseAngleDeg),
    illuminationPercent: Math.min(100, Math.max(0, illum.phase_fraction * 100)),
    ageDays,
    isWaxing: phaseAngleDeg < 180,
    distanceKm: illum.geo_dist * AU_IN_KM,
    nextNewMoonIso: nextNew ? nextNew.date.toISOString() : null,
    nextFullMoonIso: nextFull ? nextFull.date.toISOString() : null,
    moonriseIso,
    moonsetIso,
  };
}

function calculateSolarDay(isoDate: string, location: ResolvedLocation): SolarDaySnapshot {
  const observer = new Astronomy.Observer(location.latitude, location.longitude, 0);
  const dayStart = getLocalDayStartUtc(isoDate, location.timeZone);
  const dayEnd = new Date(dayStart.getTime() + MS_PER_DAY);

  const rise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, dayStart, 1);
  const set = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, dayStart, 1);

  if (!rise && !set) {
    const midday = new Date(dayStart.getTime() + MS_PER_DAY / 2);
    const sunEq = Astronomy.Equator(Astronomy.Body.Sun, midday, observer, true, true);
    const horizon = Astronomy.Horizon(midday, observer, sunEq.ra, sunEq.dec, 'normal');
    const polarState: PolarState = horizon.altitude > -0.833 ? 'polar-day' : 'polar-night';
    return {
      sunriseIso: null,
      sunsetIso: null,
      dayLengthMinutes: polarState === 'polar-day' ? 1440 : 0,
      formattedDayLength: polarState === 'polar-day' ? '24h 00m (polar day)' : '0h 00m (polar night)',
      polarState,
      displayTimeZone: location.timeZone ?? 'UTC',
    };
  }

  let dayLengthMinutes: number | null = null;
  let effectiveSet = set;

  if (rise) {
    // Pair sunrise with the sunset that follows it so day length is never negative
    const nextSet = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, rise.date, 1);
    if (nextSet && nextSet.date.getTime() > rise.date.getTime()) {
      dayLengthMinutes = (nextSet.date.getTime() - rise.date.getTime()) / 60_000;
      if (!effectiveSet || effectiveSet.date.getTime() < rise.date.getTime()) {
        if (nextSet.date.getTime() <= dayEnd.getTime()) {
          effectiveSet = nextSet;
        }
      }
    }
  } else if (set) {
    const prevStart = new Date(dayStart.getTime() - MS_PER_DAY);
    const prevRise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, prevStart, 1);
    if (prevRise && set.date.getTime() > prevRise.date.getTime()) {
      dayLengthMinutes = (set.date.getTime() - prevRise.date.getTime()) / 60_000;
    }
  }

  return {
    sunriseIso: rise ? rise.date.toISOString() : null,
    sunsetIso: effectiveSet ? effectiveSet.date.toISOString() : null,
    dayLengthMinutes,
    formattedDayLength: dayLengthMinutes !== null ? formatDayLength(dayLengthMinutes) : null,
    polarState: 'normal',
    displayTimeZone: location.timeZone ?? 'UTC',
  };
}

function getDayOffset(referenceIsoDate: string, eventDate: Date): number {
  const refUtcMidnight = parseIsoDateToUtcNoon(referenceIsoDate).getTime() - 12 * 3_600_000;
  const eventUtcMidnight = Date.UTC(
    eventDate.getUTCFullYear(),
    eventDate.getUTCMonth(),
    eventDate.getUTCDate(),
  );
  return Math.round((eventUtcMidnight - refUtcMidnight) / MS_PER_DAY);
}

const QUARTER_LABELS: Record<number, string> = {
  0: 'New Moon',
  1: 'First Quarter Moon',
  2: 'Full Moon',
  3: 'Last Quarter Moon',
};

function calculateEvents(isoDate: string, referenceTime: Date): AstronomicalEvent[] {
  const events: AstronomicalEvent[] = [];

  // Lunar quarters within ±2 UTC days
  const quarterSearchStart = new Date(referenceTime.getTime() - 3.5 * MS_PER_DAY);
  let mq = Astronomy.SearchMoonQuarter(quarterSearchStart);
  for (let i = 0; i < 3; i++) {
    const offset = getDayOffset(isoDate, mq.time.date);
    if (Math.abs(offset) <= 2) {
      const label = QUARTER_LABELS[mq.quarter] ?? 'Lunar Quarter';
      events.push({
        id: `mq-${mq.quarter}-${mq.time.date.toISOString()}`,
        kind: 'moon-quarter',
        title: label,
        utcIso: mq.time.date.toISOString(),
        isExactDay: offset === 0,
        dayOffset: offset,
        detail:
          offset === 0
            ? 'Occurs on this UTC date.'
            : offset < 0
              ? `Occurred ${Math.abs(offset)} day${Math.abs(offset) === 1 ? '' : 's'} earlier (UTC).`
              : `Occurs ${offset} day${offset === 1 ? '' : 's'} later (UTC).`,
      });
    }
    mq = Astronomy.NextMoonQuarter(mq);
  }

  // Equinoxes & Solstices in the same calendar year (or within 14 days)
  const year = referenceTime.getUTCFullYear();
  const seasons = Astronomy.Seasons(year);
  const seasonEntries = [
    { key: 'mar-equinox', title: 'March Equinox', time: seasons.mar_equinox },
    { key: 'jun-solstice', title: 'June Solstice', time: seasons.jun_solstice },
    { key: 'sep-equinox', title: 'September Equinox', time: seasons.sep_equinox },
    { key: 'dec-solstice', title: 'December Solstice', time: seasons.dec_solstice },
  ];
  for (const s of seasonEntries) {
    const offset = getDayOffset(isoDate, s.time.date);
    if (Math.abs(offset) <= 14) {
      events.push({
        id: `season-${s.key}-${year}`,
        kind: 'equinox-solstice',
        title: s.title,
        utcIso: s.time.date.toISOString(),
        isExactDay: offset === 0,
        dayOffset: offset,
        detail:
          offset === 0
            ? 'Exact astronomical seasonal turning point (UTC).'
            : offset < 0
              ? `${Math.abs(offset)} day${Math.abs(offset) === 1 ? '' : 's'} prior (UTC).`
              : `${offset} day${offset === 1 ? '' : 's'} away (UTC).`,
      });
    }
  }

  // Lunar & Solar eclipses within ±3 UTC days
  const eclipseStart = new Date(referenceTime.getTime() - 3.5 * MS_PER_DAY);
  const lunarEclipse = Astronomy.SearchLunarEclipse(eclipseStart);
  const lunarOffset = getDayOffset(isoDate, lunarEclipse.peak.date);
  if (Math.abs(lunarOffset) <= 3) {
    const kindLabel =
      lunarEclipse.kind.charAt(0).toUpperCase() + lunarEclipse.kind.slice(1);
    events.push({
      id: `lunar-eclipse-${lunarEclipse.peak.date.toISOString()}`,
      kind: 'lunar-eclipse',
      title: `${kindLabel} Lunar Eclipse`,
      utcIso: lunarEclipse.peak.date.toISOString(),
      isExactDay: lunarOffset === 0,
      dayOffset: lunarOffset,
      detail: `Global peak obscuration ~${(lunarEclipse.obscuration * 100).toFixed(0)}% (local visibility depends on location).`,
    });
  }

  const solarEclipse = Astronomy.SearchGlobalSolarEclipse(eclipseStart);
  const solarOffset = getDayOffset(isoDate, solarEclipse.peak.date);
  if (Math.abs(solarOffset) <= 3) {
    const kindLabel =
      solarEclipse.kind.charAt(0).toUpperCase() + solarEclipse.kind.slice(1);
    const obscurationText =
      solarEclipse.obscuration !== undefined
        ? `Peak obscuration ~${(solarEclipse.obscuration * 100).toFixed(0)}% at greatest eclipse.`
        : 'Global eclipse event (path varies by region).';
    events.push({
      id: `solar-eclipse-${solarEclipse.peak.date.toISOString()}`,
      kind: 'solar-eclipse',
      title: `${kindLabel} Solar Eclipse`,
      utcIso: solarEclipse.peak.date.toISOString(),
      isExactDay: solarOffset === 0,
      dayOffset: solarOffset,
      detail: obscurationText,
    });
  }

  return events.sort((a, b) => Math.abs(a.dayOffset) - Math.abs(b.dayOffset));
}

export function calculateOrbitalState(isoDate: string): OrbitalState {
  const referenceTime = parseIsoDateToUtcNoon(isoDate);
  const earthHelio = getHeliocentricLongitude(Astronomy.Body.Earth, referenceTime);
  const moonPhaseAngleDeg = normalizeDegrees(Astronomy.MoonPhase(referenceTime));
  const moonIllum = Astronomy.Illumination(Astronomy.Body.Moon, referenceTime);

  return {
    isoDate,
    earthHelioLonDeg: earthHelio.lonDeg,
    earthHelioDistAu: earthHelio.distAu,
    moonPhaseAngleDeg,
    moonIlluminationPercent: Math.min(100, Math.max(0, moonIllum.phase_fraction * 100)),
    moonPhaseName: getMoonPhaseName(moonPhaseAngleDeg),
    planets: calculatePlanets(referenceTime),
  };
}

export function calculateAstronomyReport(
  isoDate: string,
  rawLocation?: string | null,
  resolvedOverride?: ResolvedLocation | null,
): AstronomyReport {
  const referenceTime = parseIsoDateToUtcNoon(isoDate);
  const locationResolution: LocationResolution = resolvedOverride
    ? { status: 'resolved', location: resolvedOverride }
    : resolveLocationInput(rawLocation);
  const resolved = locationResolution.status === 'resolved' ? locationResolution.location : null;
  const earthHelio = getHeliocentricLongitude(Astronomy.Body.Earth, referenceTime);

  return {
    isoDate,
    referenceUtcIso: referenceTime.toISOString(),
    location: locationResolution,
    moon: calculateMoon(referenceTime, isoDate, resolved),
    solar: resolved ? calculateSolarDay(isoDate, resolved) : null,
    earthHelioLonDeg: earthHelio.lonDeg,
    earthHelioDistAu: earthHelio.distAu,
    planets: calculatePlanets(referenceTime),
    events: calculateEvents(isoDate, referenceTime),
  };
}
