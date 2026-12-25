import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getCharacterPoolForGender,
  getInitialSpiritCharacter,
  pickNextUnseenSpiritCharacter,
} from '../data/spiritCharacters.ts';
import { validateProfileInput } from './dateValidation.ts';

test('Spirit characters strictly respect gender preference and avoid repeats until pool exhausted', () => {
  const malePool = getCharacterPoolForGender('male');
  const femalePool = getCharacterPoolForGender('female');
  const mixedPool = getCharacterPoolForGender('prefer-not-to-say');
  const unsetPool = getCharacterPoolForGender(null);

  assert.ok(malePool.length >= 8);
  assert.ok(femalePool.length >= 8);
  assert.equal(malePool.every((c) => c.gender === 'male'), true);
  assert.equal(femalePool.every((c) => c.gender === 'female'), true);
  assert.equal(mixedPool.length, malePool.length + femalePool.length);
  assert.equal(unsetPool.length, mixedPool.length);

  // Exhaust male pool with zero repeats
  const firstMale = getInitialSpiritCharacter('2006-12-25', 'male');
  assert.equal(firstMale.gender, 'male');
  let seen = [firstMale.id];
  let currId = firstMale.id;
  for (let i = 1; i < malePool.length; i++) {
    const res = pickNextUnseenSpiritCharacter('male', seen, currId);
    assert.equal(res.character.gender, 'male');
    assert.equal(seen.includes(res.character.id), false, `Repeated ${res.character.id} before exhausting pool`);
    seen = res.nextSeenIds;
    currId = res.character.id;
  }
  assert.equal(new Set(seen).size, malePool.length);

  // After exhaustion, restarts cleanly without repeating immediately shown character
  const restarted = pickNextUnseenSpiritCharacter('male', seen, currId);
  assert.equal(restarted.character.gender, 'male');
  assert.notEqual(restarted.character.id, currId);
  assert.equal(restarted.nextSeenIds.length, 1);

  // Exhaust female pool with zero repeats
  const firstFemale = getInitialSpiritCharacter('2006-12-25', 'female');
  assert.equal(firstFemale.gender, 'female');
  let seenF = [firstFemale.id];
  let currF = firstFemale.id;
  for (let i = 1; i < femalePool.length; i++) {
    const res = pickNextUnseenSpiritCharacter('female', seenF, currF);
    assert.equal(res.character.gender, 'female');
    assert.equal(seenF.includes(res.character.id), false);
    seenF = res.nextSeenIds;
    currF = res.character.id;
  }
  assert.equal(new Set(seenF).size, femalePool.length);
});

test('validateProfileInput preserves selectedLocation coordinates accurately', () => {
  const loc = {
    label: 'Guntur, Andhra Pradesh, India',
    name: 'Guntur',
    admin1: 'Andhra Pradesh',
    country: 'India',
    latitude: 16.29974,
    longitude: 80.45729,
    timeZone: 'Asia/Kolkata',
  };
  const ok = validateProfileInput('25-12-2006', 'Guntur, Andhra Pradesh, India', 'male', loc);
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.value.selectedLocation?.latitude, 16.29974);
    assert.equal(ok.value.selectedLocation?.longitude, 80.45729);
    assert.equal(ok.value.gender, 'male');
  }
});
