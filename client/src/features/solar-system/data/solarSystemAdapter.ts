import { calculateOrbitalState } from '../../../lib/astronomy.ts';
import type { OrbitalState } from '../../../types/astronomy.ts';
import {
  SOLAR_BODY_METADATA,
  type SolarBodyId,
  type SolarBodyMetadata,
} from './planetMetadata.ts';

export type Vec3 = readonly [number, number, number];

export interface SolarSystemBodyState {
  id: SolarBodyId;
  meta: SolarBodyMetadata;
  position: Vec3;
  eclipticLongitudeDeg: number; // Heliocentric longitude (0..360°)
  helioDistanceAu: number | null; // Sun = null
  geoDistanceAu: number | null; // Earth = 0, Sun = earthHelioDistAu
  apparentMagnitude: number | null;
  constellationName: string | null;
  visibilityEstimate: string | null;
}

export interface SolarSystemSnapshot {
  isoDate: string;
  moonPhaseAngleDeg: number;
  moonIlluminationPercent: number;
  moonPhaseName: string;
  bodies: readonly SolarSystemBodyState[];
}

/**
 * Converts heliocentric ecliptic longitude (degrees) into a right-handed Three.js
 * scene coordinate where +X is 0° (March Equinox direction), +Y is ecliptic north,
 * and planets advance counter-clockwise when viewed from above (+Y).
 */
export function eclipticToScenePosition(
  orbitRadius: number,
  eclipticLonDeg: number,
  orbitInclinationDeg = 0,
): Vec3 {
  if (orbitRadius === 0) {
    return [0, 0, 0];
  }
  const lonRad = (eclipticLonDeg * Math.PI) / 180;
  const inclRad = (orbitInclinationDeg * Math.PI) / 180;

  const x = Math.cos(lonRad) * orbitRadius;
  const zFlat = -Math.sin(lonRad) * orbitRadius;
  const y = Math.sin(lonRad) * Math.sin(inclRad) * orbitRadius;
  const z = zFlat * Math.cos(inclRad);

  return [x, y, z];
}

export function buildOrbitPathPoints(
  orbitRadius: number,
  orbitInclinationDeg = 0,
  segments = 128,
): Vec3[] {
  const points: Vec3[] = [];
  for (let i = 0; i <= segments; i++) {
    const lonDeg = (i / segments) * 360;
    points.push(eclipticToScenePosition(orbitRadius, lonDeg, orbitInclinationDeg));
  }
  return points;
}

export function adaptOrbitalStateToScene(orbital: OrbitalState): SolarSystemSnapshot {
  const sunState: SolarSystemBodyState = {
    id: 'sun',
    meta: SOLAR_BODY_METADATA.sun,
    position: [0, 0, 0],
    eclipticLongitudeDeg: 0,
    helioDistanceAu: 0,
    geoDistanceAu: orbital.earthHelioDistAu,
    apparentMagnitude: -26.74,
    constellationName: null,
    visibilityEstimate: 'Illuminates the daytime sky and powers all planetary orbits.',
  };

  const earthMeta = SOLAR_BODY_METADATA.earth;
  const earthState: SolarSystemBodyState = {
    id: 'earth',
    meta: earthMeta,
    position: eclipticToScenePosition(
      earthMeta.orbitRadius,
      orbital.earthHelioLonDeg,
      earthMeta.orbitInclinationDeg,
    ),
    eclipticLongitudeDeg: orbital.earthHelioLonDeg,
    helioDistanceAu: orbital.earthHelioDistAu,
    geoDistanceAu: 0,
    apparentMagnitude: null,
    constellationName: null,
    visibilityEstimate: 'Observer reference frame (heliocentric position plotted here).',
  };

  const planetStates: SolarSystemBodyState[] = orbital.planets.map((planet) => {
    const meta = SOLAR_BODY_METADATA[planet.id];
    return {
      id: planet.id,
      meta,
      position: eclipticToScenePosition(
        meta.orbitRadius,
        planet.heliocentricLonDeg,
        meta.orbitInclinationDeg,
      ),
      eclipticLongitudeDeg: planet.heliocentricLonDeg,
      helioDistanceAu: planet.helioDistanceAu,
      geoDistanceAu: planet.geoDistanceAu,
      apparentMagnitude: planet.magnitude,
      constellationName: planet.constellationName,
      visibilityEstimate: planet.visibilityEstimate,
    };
  });

  const bodiesById = new Map<SolarBodyId, SolarSystemBodyState>();
  bodiesById.set('sun', sunState);
  bodiesById.set('earth', earthState);
  for (const state of planetStates) {
    bodiesById.set(state.id, state);
  }

  const orderedIds: readonly SolarBodyId[] = [
    'sun',
    'mercury',
    'venus',
    'earth',
    'mars',
    'jupiter',
    'saturn',
    'uranus',
    'neptune',
  ];

  const bodies = orderedIds
    .map((id) => bodiesById.get(id))
    .filter((entry): entry is SolarSystemBodyState => entry !== undefined);

  return {
    isoDate: orbital.isoDate,
    moonPhaseAngleDeg: orbital.moonPhaseAngleDeg,
    moonIlluminationPercent: orbital.moonIlluminationPercent,
    moonPhaseName: orbital.moonPhaseName,
    bodies,
  };
}

export function getSolarSystemSnapshot(isoDate: string): SolarSystemSnapshot {
  const orbital = calculateOrbitalState(isoDate);
  return adaptOrbitalStateToScene(orbital);
}
