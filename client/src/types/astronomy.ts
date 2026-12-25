export type PlanetId =
  | 'mercury'
  | 'venus'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune';

export interface CityPreset {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  timeZone: string;
  aliases: readonly string[];
}

export interface ResolvedLocation {
  label: string;
  latitude: number;
  longitude: number;
  source: 'coordinates' | 'preset' | 'geocoded';
  timeZone: string | null;
}

export type LocationResolution =
  | { status: 'empty' }
  | { status: 'resolved'; location: ResolvedLocation }
  | { status: 'unrecognized'; query: string; message: string };

export type MoonPhaseName =
  | 'New Moon'
  | 'Waxing Crescent'
  | 'First Quarter'
  | 'Waxing Gibbous'
  | 'Full Moon'
  | 'Waning Gibbous'
  | 'Last Quarter'
  | 'Waning Crescent';

export interface MoonSnapshot {
  phaseAngleDeg: number;
  phaseName: MoonPhaseName;
  illuminationPercent: number;
  ageDays: number;
  isWaxing: boolean;
  distanceKm: number;
  nextNewMoonIso: string | null;
  nextFullMoonIso: string | null;
  moonriseIso: string | null;
  moonsetIso: string | null;
}

export type PolarState = 'normal' | 'polar-day' | 'polar-night';

export interface SolarDaySnapshot {
  sunriseIso: string | null;
  sunsetIso: string | null;
  dayLengthMinutes: number | null;
  formattedDayLength: string | null;
  polarState: PolarState;
  displayTimeZone: string;
}

export interface PlanetSnapshot {
  id: PlanetId;
  name: string;
  symbol: string;
  color: string;
  heliocentricLonDeg: number;
  helioDistanceAu: number;
  geoDistanceAu: number;
  magnitude: number;
  elongationDeg: number;
  visibilityPeriod: 'morning' | 'evening';
  visibilityEstimate: string;
  constellationName: string;
  constellationSymbol: string;
  ringOrder: number;
  isOuter: boolean;
}

export interface OrbitalState {
  isoDate: string;
  earthHelioLonDeg: number;
  earthHelioDistAu: number;
  moonPhaseAngleDeg: number;
  moonIlluminationPercent: number;
  moonPhaseName: MoonPhaseName;
  planets: readonly {
    id: PlanetId;
    name: string;
    symbol: string;
    color: string;
    heliocentricLonDeg: number;
    helioDistanceAu: number;
    geoDistanceAu: number;
    magnitude: number;
    elongationDeg: number;
    visibilityPeriod: 'morning' | 'evening';
    visibilityEstimate: string;
    constellationName: string;
    constellationSymbol: string;
    ringOrder: number;
    isOuter: boolean;
  }[];
}

export type AstronomicalEventKind =
  | 'moon-quarter'
  | 'equinox-solstice'
  | 'lunar-eclipse'
  | 'solar-eclipse';

export interface AstronomicalEvent {
  id: string;
  kind: AstronomicalEventKind;
  title: string;
  utcIso: string;
  isExactDay: boolean;
  dayOffset: number;
  detail: string;
}

export interface AstronomyReport {
  isoDate: string;
  referenceUtcIso: string;
  location: LocationResolution;
  moon: MoonSnapshot;
  solar: SolarDaySnapshot | null;
  earthHelioLonDeg: number;
  earthHelioDistAu: number;
  planets: readonly PlanetSnapshot[];
  events: readonly AstronomicalEvent[];
}
