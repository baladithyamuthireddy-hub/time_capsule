import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateLifeStats,
  DEFAULT_BREATH_RATE_PER_MIN,
  DEFAULT_HEART_RATE_BPM,
} from './lifeStats.ts';

test('calculateLifeStats computes exact birthday years/months/days and leap-year totals', () => {
  const refNow = new Date('2026-12-25T12:00:00Z');
  const stats = calculateLifeStats('2006-12-25', refNow);
  assert.equal(stats.years, 20);
  assert.equal(stats.months, 0);
  assert.equal(stats.days, 0);
  assert.equal(stats.totalDays, 7305); // Includes 2008, 2012, 2016, 2020, 2024 leap days
  assert.equal(stats.nextBirthdayInDays, 0);
  assert.equal(stats.earthOrbits, 20);
  assert.equal(stats.estimatedHeartbeats, stats.totalMinutes * DEFAULT_HEART_RATE_BPM);
  assert.equal(stats.estimatedBreaths, stats.totalMinutes * DEFAULT_BREATH_RATE_PER_MIN);
});

test('calculateLifeStats handles leap-day births (29-02-2004) without crashing', () => {
  const refNow = new Date('2026-02-27T00:00:00Z');
  const stats = calculateLifeStats('2004-02-29', refNow);
  assert.equal(stats.years, 21);
  assert.equal(stats.nextBirthdayInDays, 1); // Feb 28 in non-leap 2026
  assert.ok(stats.totalDays > 8000);
});

test('calculateLifeStats clamps future dates safely to zero elapsed', () => {
  const refNow = new Date('2026-12-25T00:00:00Z');
  const stats = calculateLifeStats('2030-01-01', refNow);
  assert.equal(stats.totalDays, 0);
  assert.equal(stats.years, 0);
  assert.equal(stats.estimatedHeartbeats, 0);
});
