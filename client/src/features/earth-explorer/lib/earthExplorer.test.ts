import assert from 'node:assert/strict';
import test from 'node:test';
import { clusterEarthquakes, extractRoughRegion } from './earthCluster.ts';
import { calculateSubsolarPoint, calculateTerminatorData } from './earthTerminator.ts';

test('Subsolar latitude matches solstices and equinoxes accurately', () => {
  const junSolstice = calculateSubsolarPoint('2024-06-21', 12);
  assert.ok(
    junSolstice.subsolar.lat > 23.0 && junSolstice.subsolar.lat < 23.6,
    `Expected ~+23.4° on June solstice, got ${junSolstice.subsolar.lat}`,
  );
  // At 12:00 UTC the Sun is near the prime meridian (0° longitude)
  assert.ok(
    Math.abs(junSolstice.subsolar.lng) < 5,
    `Expected subsolar longitude near 0° at 12:00 UTC, got ${junSolstice.subsolar.lng}`,
  );

  const decSolstice = calculateSubsolarPoint('2024-12-21', 12);
  assert.ok(
    decSolstice.subsolar.lat < -23.0 && decSolstice.subsolar.lat > -23.6,
    `Expected ~-23.4° on December solstice, got ${decSolstice.subsolar.lat}`,
  );

  const marEquinox = calculateSubsolarPoint('2024-03-20', 12);
  assert.ok(Math.abs(marEquinox.subsolar.lat) < 0.6);
});

test('Terminator data produces bounded coordinates and selects correct dark pole', () => {
  const summer = calculateTerminatorData('2024-06-21', 12, 10);
  assert.equal(summer.darkPole, 'south');
  assert.ok(summer.terminatorLine.length > 30);
  assert.ok(summer.nightPolygon.length > summer.terminatorLine.length);
  for (const pt of summer.terminatorLine) {
    assert.ok(pt.lat >= -85 && pt.lat <= 85);
    assert.ok(pt.lng >= -180 && pt.lng <= 180);
  }

  const winter = calculateTerminatorData('2024-12-21', 12, 10);
  assert.equal(winter.darkPole, 'north');
});

test('clusterEarthquakes groups nearby quakes at low zoom and separates them at high zoom', () => {
  const items = [
    {
      id: 'a',
      magnitude: 4.5,
      place: '10 km N of Tokyo, Japan',
      depthKm: 35,
      latitude: 35.7,
      longitude: 139.7,
      timestampIso: '2024-04-08T01:00:00Z',
      tsunami: false,
      url: null,
    },
    {
      id: 'b',
      magnitude: 5.2,
      place: '20 km E of Tokyo, Japan',
      depthKm: 28,
      latitude: 35.8,
      longitude: 139.9,
      timestampIso: '2024-04-08T02:00:00Z',
      tsunami: false,
      url: null,
    },
    {
      id: 'c',
      magnitude: 4.9,
      place: 'Near Santiago, Chile',
      depthKm: 50,
      latitude: -33.4,
      longitude: -70.6,
      timestampIso: '2024-04-08T03:00:00Z',
      tsunami: false,
      url: null,
    },
  ];

  const clustered = clusterEarthquakes(items, 2, true);
  assert.equal(clustered.length, 2);
  const japanCluster = clustered.find((c) => c.count === 2);
  assert.ok(japanCluster);
  assert.equal(japanCluster.maxMagnitude, 5.2);

  const unclustered = clusterEarthquakes(items, 8, true);
  assert.equal(unclustered.length, 3);
  assert.equal(extractRoughRegion('10 km N of Tokyo, Japan'), 'Japan');
});
