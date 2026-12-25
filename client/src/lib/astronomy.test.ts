import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addDaysToIsoDate,
  calculateAstronomyReport,
  calculateOrbitalState,
  getMoonPhaseName,
  parseIsoDateToUtcNoon,
} from './astronomy.ts';
import { resolveLocationInput } from './location.ts';

test('Apollo 11 landing date (1969-07-20) reports Waxing Crescent moon', () => {
  const report = calculateAstronomyReport('1969-07-20', '28.57, -80.65');
  assert.equal(report.moon.phaseName, 'Waxing Crescent');
  assert.ok(
    report.moon.illuminationPercent > 28 && report.moon.illuminationPercent < 42,
    `Expected ~33-38% illumination, got ${report.moon.illuminationPercent}`,
  );
  assert.ok(report.moon.ageDays > 5 && report.moon.ageDays < 7.5);
  assert.equal(report.moon.isWaxing, true);
});

test('Full Moon date (2024-01-25) reports Full Moon near 100% illumination', () => {
  const report = calculateAstronomyReport('2024-01-25');
  assert.equal(report.moon.phaseName, 'Full Moon');
  assert.ok(
    report.moon.illuminationPercent > 98,
    `Expected >98% illumination, got ${report.moon.illuminationPercent}`,
  );
  assert.equal(report.solar, null);
  assert.equal(report.location.status, 'empty');
});

test('March 20, 2024 detects March Equinox event on exact UTC date', () => {
  const report = calculateAstronomyReport('2024-03-20');
  const equinox = report.events.find((e) => e.kind === 'equinox-solstice');
  assert.ok(equinox, 'Expected March Equinox event');
  assert.equal(equinox.title, 'March Equinox');
  assert.equal(equinox.isExactDay, true);
});

test('April 8, 2024 detects Total Solar Eclipse event', () => {
  const report = calculateAstronomyReport('2024-04-08');
  const eclipse = report.events.find((e) => e.kind === 'solar-eclipse');
  assert.ok(eclipse, 'Expected Solar Eclipse event on 2024-04-08');
  assert.equal(eclipse.isExactDay, true);
  assert.match(eclipse.title, /Total Solar Eclipse/i);
});

test('Mumbai preset resolves sunrise, sunset, moonrise, moonset, and realistic day length', () => {
  const report = calculateAstronomyReport('2024-06-21', 'Mumbai, India');
  assert.equal(report.location.status, 'resolved');
  assert.ok(report.solar, 'Expected solar snapshot');
  assert.equal(report.solar.polarState, 'normal');
  assert.ok(report.solar.sunriseIso, 'Expected sunrise');
  assert.ok(report.solar.sunsetIso, 'Expected sunset');
  assert.ok(
    report.solar.dayLengthMinutes !== null &&
      report.solar.dayLengthMinutes > 760 &&
      report.solar.dayLengthMinutes < 820,
    `Expected ~13h15m day length in Mumbai summer solstice, got ${report.solar.dayLengthMinutes}`,
  );
  assert.ok(report.moon.moonriseIso !== null || report.moon.moonsetIso !== null);
});

test('Extreme northern latitude handles polar day and polar night cleanly', () => {
  const summer = calculateAstronomyReport('2024-06-21', '70.0, 25.0');
  assert.ok(summer.solar);
  assert.equal(summer.solar.polarState, 'polar-day');
  assert.equal(summer.solar.dayLengthMinutes, 1440);

  const winter = calculateAstronomyReport('2024-12-21', '70.0, 25.0');
  assert.ok(winter.solar);
  assert.equal(winter.solar.polarState, 'polar-night');
  assert.equal(winter.solar.dayLengthMinutes, 0);
});

test('All 7 planets return valid ecliptic longitudes, distances, and constellations', () => {
  const report = calculateAstronomyReport('2025-01-15');
  assert.equal(report.planets.length, 7);
  for (const planet of report.planets) {
    assert.ok(planet.heliocentricLonDeg >= 0 && planet.heliocentricLonDeg < 360);
    assert.ok(Number.isFinite(planet.helioDistanceAu) && planet.helioDistanceAu > 0);
    assert.ok(Number.isFinite(planet.geoDistanceAu) && planet.geoDistanceAu > 0);
    assert.ok(Number.isFinite(planet.magnitude));
    assert.ok(planet.constellationName.length > 0);
    assert.match(planet.visibilityEstimate, /estimate/i);
  }
});

test('Location parser handles coordinates, hemispheres, presets, and unknown text honestly', () => {
  const coord = resolveLocationInput('40.71° N, 74.00° W');
  assert.equal(coord.status, 'resolved');
  if (coord.status === 'resolved') {
    assert.ok(Math.abs(coord.location.latitude - 40.71) < 0.001);
    assert.ok(Math.abs(coord.location.longitude - -74.0) < 0.001);
    assert.equal(coord.location.timeZone, null);
  }

  const outOfRange = resolveLocationInput('95, 200');
  assert.equal(outOfRange.status, 'unrecognized');

  const unknown = resolveLocationInput('Atlantis');
  assert.equal(unknown.status, 'unrecognized');

  const preset = resolveLocationInput('tokyo');
  assert.equal(preset.status, 'resolved');
  if (preset.status === 'resolved') {
    assert.equal(preset.location.timeZone, 'Asia/Tokyo');
  }
});

test('Orbital replay helper shifts dates and moon phase helpers cover full cycle', () => {
  assert.equal(addDaysToIsoDate('2024-02-28', 1), '2024-02-29');
  assert.equal(addDaysToIsoDate('2024-02-29', 1), '2024-03-01');
  const orb = calculateOrbitalState('2024-07-01');
  assert.equal(orb.planets.length, 7);
  assert.ok(orb.earthHelioLonDeg >= 0 && orb.earthHelioLonDeg < 360);

  assert.equal(getMoonPhaseName(0), 'New Moon');
  assert.equal(getMoonPhaseName(90), 'First Quarter');
  assert.equal(getMoonPhaseName(180), 'Full Moon');
  assert.equal(getMoonPhaseName(270), 'Last Quarter');
  assert.equal(getMoonPhaseName(359), 'New Moon');
});

test('Invalid ISO calendar dates throw explicit errors', () => {
  assert.throws(() => parseIsoDateToUtcNoon('not-a-date'));
  assert.throws(() => parseIsoDateToUtcNoon('2023-02-29'));
});
