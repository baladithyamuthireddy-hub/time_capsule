import * as Astronomy from 'astronomy-engine';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface SubsolarTerminatorData {
  utcIso: string;
  subsolar: LatLng;
  terminatorLine: LatLng[];
  nightPolygon: LatLng[];
  darkPole: 'north' | 'south' | 'equinox';
}

function normalizeLongitude(lon: number): number {
  let out = ((lon + 180) % 360 + 360) % 360 - 180;
  if (out === -180 && lon > 0) out = 180;
  return out;
}

/**
 * Calculates the exact subsolar point (where the Sun is directly overhead)
 * for a given UTC calendar date and hour using Astronomy Engine.
 */
export function calculateSubsolarPoint(isoDate: string, utcHour: number): {
  utcIso: string;
  subsolar: LatLng;
} {
  const parts = isoDate.split('-');
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  const clampedHour = Math.max(0, Math.min(23.99, utcHour));
  const wholeHours = Math.floor(clampedHour);
  const minutes = Math.round((clampedHour - wholeHours) * 60);

  const utcDate = new Date(Date.UTC(year, month - 1, day, wholeHours, minutes, 0));
  const observer = new Astronomy.Observer(0, 0, 0);
  const eq = Astronomy.Equator(Astronomy.Body.Sun, utcDate, observer, true, true);
  const gmstHours = Astronomy.SiderealTime(utcDate);

  const lat = eq.dec; // Solar declination = subsolar latitude
  const lng = normalizeLongitude((eq.ra - gmstHours) * 15);

  return {
    utcIso: utcDate.toISOString(),
    subsolar: { lat, lng },
  };
}

/**
 * Computes the solar day/night terminator curve and a closed GeoJSON-style
 * polygon (in Leaflet [lat, lng] order) covering the night hemisphere.
 */
export function calculateTerminatorData(
  isoDate: string,
  utcHour = 12,
  stepDeg = 4,
): SubsolarTerminatorData {
  const { utcIso, subsolar } = calculateSubsolarPoint(isoDate, utcHour);

  // Near equinox, tan(declination) approaches zero — handle cleanly as great circle meridian band
  if (Math.abs(subsolar.lat) < 0.15) {
    const startNight = normalizeLongitude(subsolar.lng + 90);
    const endNight = normalizeLongitude(subsolar.lng + 270);
    const terminatorLine: LatLng[] = [];
    for (let lat = -85; lat <= 85; lat += 5) {
      terminatorLine.push({ lat, lng: startNight });
    }
    const nightPolygon: LatLng[] = [
      { lat: -85, lng: startNight },
      { lat: 85, lng: startNight },
      { lat: 85, lng: endNight > startNight ? endNight : endNight + 360 },
      { lat: -85, lng: endNight > startNight ? endNight : endNight + 360 },
    ];
    return { utcIso, subsolar, terminatorLine, nightPolygon, darkPole: 'equinox' };
  }

  const latRad = (subsolar.lat * Math.PI) / 180;
  const tanDec = Math.tan(latRad);
  const terminatorLine: LatLng[] = [];

  for (let lng = -180; lng <= 180; lng += stepDeg) {
    const hourAngleRad = ((lng - subsolar.lng) * Math.PI) / 180;
    const termLatRad = Math.atan(-Math.cos(hourAngleRad) / tanDec);
    const termLat = Math.max(-85, Math.min(85, (termLatRad * 180) / Math.PI));
    terminatorLine.push({ lat: termLat, lng });
  }

  // If Sun is in the Northern Hemisphere (subsolar.lat > 0), the South Pole is in darkness
  const darkPoleLat = subsolar.lat > 0 ? -85 : 85;
  const nightPolygon: LatLng[] = [
    ...terminatorLine,
    { lat: darkPoleLat, lng: 180 },
    { lat: darkPoleLat, lng: -180 },
  ];

  return {
    utcIso,
    subsolar,
    terminatorLine,
    nightPolygon,
    darkPole: subsolar.lat > 0 ? 'south' : 'north',
  };
}
