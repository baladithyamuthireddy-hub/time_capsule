import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateAgeSummary,
  formatIsoDateForDisplay,
  isoToDmy,
  maskDmyInput,
  parseDmyToIso,
  validateProfileInput,
} from './dateValidation.ts';

test('DD-MM-YYYY parsing converts accurately and rejects American MM-DD-YYYY guesses', () => {
  assert.equal(parseDmyToIso('25-12-2006'), '2006-12-25');
  assert.equal(parseDmyToIso('25/12/2006'), '2006-12-25');
  assert.equal(parseDmyToIso('12-25-2006'), null); // Rejects MM-DD-YYYY
  assert.equal(parseDmyToIso('29-02-2004'), '2004-02-29'); // Leap year valid
  assert.equal(parseDmyToIso('29-02-2023'), null); // Non-leap year rejected
  assert.equal(isoToDmy('2006-12-25'), '25-12-2006');
  assert.equal(formatIsoDateForDisplay('2006-12-25'), 'Monday, 25 December 2006');
});

test('maskDmyInput inserts dashes cleanly while typing digits', () => {
  assert.equal(maskDmyInput('25'), '25');
  assert.equal(maskDmyInput('2512'), '25-12');
  assert.equal(maskDmyInput('25122006'), '25-12-2006');
  assert.equal(maskDmyInput('25/12/200699'), '25-12-2006');
});

test('validateProfileInput enforces DD-MM-YYYY date, rejects MM-DD-YYYY, and accepts optional birthplace & gender', () => {
  const emptyDate = validateProfileInput('', '');
  assert.equal(emptyDate.ok, false);
  if (!emptyDate.ok) assert.equal(emptyDate.field, 'date');

  const usDate = validateProfileInput('12-25-2006', '');
  assert.equal(usDate.ok, false);
  if (!usDate.ok) assert.equal(usDate.field, 'date');

  const future = validateProfileInput('01-01-2099', '');
  assert.equal(future.ok, false);
  if (!future.ok) assert.equal(future.field, 'date');

  const pre1900 = validateProfileInput('31-12-1899', '');
  assert.equal(pre1900.ok, false);

  const ok = validateProfileInput('25-12-2006', 'Mumbai', 'prefer-not-to-say');
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.value.isoDate, '2006-12-25');
    assert.equal(ok.value.dmyDate, '25-12-2006');
    assert.equal(ok.value.location, 'Mumbai');
    assert.equal(ok.value.gender, 'prefer-not-to-say');
  }

  const leapOk = validateProfileInput('29-02-2004', '', null);
  assert.equal(leapOk.ok, true);
  if (leapOk.ok) {
    assert.equal(leapOk.value.isoDate, '2004-02-29');
    assert.equal(leapOk.value.location, null);
    assert.equal(leapOk.value.gender, null);
  }
});

test('calculateAgeSummary handles exact birthday boundaries', () => {
  const exact = calculateAgeSummary('2006-12-25', '2026-12-25');
  assert.equal(exact.years, 20);
  assert.ok(exact.totalDays >= 7304);

  const dayBefore = calculateAgeSummary('2006-12-25', '2026-12-24');
  assert.equal(dayBefore.years, 19);
});
