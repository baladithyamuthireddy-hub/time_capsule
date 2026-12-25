import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildOrbitPathPoints,
  eclipticToScenePosition,
  getSolarSystemSnapshot,
} from './solarSystemAdapter.ts';

test('eclipticToScenePosition places 0° on +X and 90° on -Z for counter-clockwise orbit', () => {
  const [x0, y0, z0] = eclipticToScenePosition(10, 0, 0);
  assert.ok(Math.abs(x0 - 10) < 1e-9);
  assert.ok(Math.abs(y0) < 1e-9);
  assert.ok(Math.abs(z0) < 1e-9);

  const [x90, y90, z90] = eclipticToScenePosition(10, 90, 0);
  assert.ok(Math.abs(x90) < 1e-9);
  assert.ok(Math.abs(y90) < 1e-9);
  assert.ok(Math.abs(z90 - -10) < 1e-9);
});

test('getSolarSystemSnapshot returns Sun plus all 8 planets derived from astronomy-engine', () => {
  const snap = getSolarSystemSnapshot('2024-04-08');
  assert.equal(snap.bodies.length, 9);
  const ids = snap.bodies.map((b) => b.id);
  assert.deepEqual(ids, [
    'sun',
    'mercury',
    'venus',
    'earth',
    'mars',
    'jupiter',
    'saturn',
    'uranus',
    'neptune',
  ]);

  const earth = snap.bodies.find((b) => b.id === 'earth');
  assert.ok(earth);
  assert.equal(earth.geoDistanceAu, 0);
  assert.ok(earth.helioDistanceAu !== null && earth.helioDistanceAu > 0.98 && earth.helioDistanceAu < 1.02);

  const saturn = snap.bodies.find((b) => b.id === 'saturn');
  assert.ok(saturn);
  assert.ok(saturn.eclipticLongitudeDeg > 340 && saturn.eclipticLongitudeDeg < 342);
  assert.equal(saturn.constellationName, 'Aquarius');
});

test('Historical dates produce distinct planetary positions', () => {
  const apollo = getSolarSystemSnapshot('1969-07-20');
  const modern = getSolarSystemSnapshot('2024-04-08');

  const earthApollo = apollo.bodies.find((b) => b.id === 'earth');
  const earthModern = modern.bodies.find((b) => b.id === 'earth');
  assert.ok(earthApollo && earthModern);
  assert.ok(
    Math.abs(earthApollo.eclipticLongitudeDeg - earthModern.eclipticLongitudeDeg) > 40,
    'Earth should sit at a distinct heliocentric longitude between July and April',
  );

  const marsApollo = apollo.bodies.find((b) => b.id === 'mars');
  const marsModern = modern.bodies.find((b) => b.id === 'mars');
  assert.ok(marsApollo && marsModern);
  assert.notEqual(
    Math.round(marsApollo.eclipticLongitudeDeg),
    Math.round(marsModern.eclipticLongitudeDeg),
  );
});

test('buildOrbitPathPoints produces a closed loop of exact radius', () => {
  const pts = buildOrbitPathPoints(12, 2.5, 64);
  assert.equal(pts.length, 65);
  const first = pts[0];
  const last = pts[64];
  assert.ok(first && last);
  assert.ok(Math.abs(first[0] - last[0]) < 1e-6);
  assert.ok(Math.abs(first[1] - last[1]) < 1e-6);
  assert.ok(Math.abs(first[2] - last[2]) < 1e-6);
  for (const [x, y, z] of pts) {
    const r = Math.hypot(x, y, z);
    assert.ok(Math.abs(r - 12) < 1e-6);
  }
});
