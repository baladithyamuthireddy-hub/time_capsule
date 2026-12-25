import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import { createApp } from '../app.ts';
import { TtlCache } from '../lib/cache.ts';
import {
  getBirthdayDiscovery,
  gregorianToSakaDate,
  isIndiaRelatedText,
} from '../services/indiaDiscoveryService.ts';
import { getYearProfile } from '../services/yearProfileService.ts';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('isIndiaRelatedText accurately matches India topics and excludes homonym false positives', () => {
  assert.equal(isIndiaRelatedText('ISRO launches Chandrayaan-3 from Sriharikota.'), true);
  assert.equal(isIndiaRelatedText('Atal Bihari Vajpayee, 10th Prime Minister of India'), true);
  assert.equal(isIndiaRelatedText('Vidya Balan, Indian actress born in Mumbai'), true);
  assert.equal(isIndiaRelatedText('1947 – India gains independence from British rule.'), true);

  // False positives that must NOT be labelled Indian history
  assert.equal(isIndiaRelatedText('Northwest Indian War: General Anthony Wayne builds fort.'), false);
  assert.equal(isIndiaRelatedText('American Indian Removal Act signed in Washington.'), false);
  assert.equal(isIndiaRelatedText('West Indies win cricket series in Barbados.'), false);
  assert.equal(isIndiaRelatedText('Indiana Governor signs state highway bill.'), false);
  assert.equal(isIndiaRelatedText('Indonesian film director born in Jakarta.'), false);
  assert.equal(isIndiaRelatedText('The Masque of Indian and China Knights performed at court.'), false);
});

test('gregorianToSakaDate matches India National Calendar (Saka Era) including leap years', () => {
  // 2024 is a leap year -> Chaitra 1 falls on 21 March 2024 (Saka 1946)
  assert.equal(gregorianToSakaDate('2024-03-21').formatted, '1 Chaitra 1946 Saka');
  // 2006 is a non-leap year -> Chaitra 1 falls on 22 March 2006 (Saka 1928)
  assert.equal(gregorianToSakaDate('2006-03-22').formatted, '1 Chaitra 1928 Saka');
  // Pre-March dates belong to the previous Saka year
  assert.equal(gregorianToSakaDate('2000-01-01').formatted, '11 Pausha 1921 Saka');
  assert.equal(gregorianToSakaDate('2004-02-29').formatted, '10 Phalguna 1925 Saka');
  assert.equal(gregorianToSakaDate('1995-08-15').formatted, '24 Shravana 1917 Saka');
  assert.equal(gregorianToSakaDate('2006-12-25').formatted, '4 Pausha 1928 Saka');
});

test('getBirthdayDiscovery separates India and World timelines, matches MM-DD across any year, and deduplicates', async () => {
  const mockFetch = (async () =>
    jsonResponse({
      selected: [
        {
          year: 1947,
          text: 'India gains independence from British rule on 15 August 1947.',
          pages: [
            {
              titles: { normalized: 'Indian Independence Act 1947' },
              extract: 'The act partitioned British India into India and Pakistan.',
              thumbnail: { source: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/330px-India1947.jpg' },
              content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Indian_Independence_Act_1947' } },
            },
          ],
        },
        {
          year: 1969,
          text: 'The Woodstock Music and Art Fair opens in Bethel, New York.',
          pages: [
            {
              titles: { normalized: 'Woodstock' },
              content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Woodstock' } },
            },
          ],
        },
      ],
      events: [
        // Exact duplicate that should be deduplicated
        {
          year: 1947,
          text: 'India gains independence from British rule on 15 August 1947.',
          pages: [],
        },
        // False positive that should go to world, NOT India
        {
          year: 1793,
          text: 'Northwest Indian War battle begins in Indiana Territory.',
          pages: [],
        },
      ],
      births: [
        {
          year: 1872,
          text: 'Sri Aurobindo, Indian philosopher and yogi (died 1950)',
          pages: [
            {
              titles: { normalized: 'Sri Aurobindo' },
              extract: 'Sri Aurobindo was an Indian philosopher, yogi, and poet.',
              thumbnail: { source: 'https://upload.wikimedia.org/wikipedia/commons/a/ab/Sri_Aurobindo.jpg' },
              content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Sri_Aurobindo' } },
            },
          ],
        },
        {
          year: 1990,
          text: 'Jennifer Lawrence, American actress',
          pages: [
            {
              titles: { normalized: 'Jennifer Lawrence' },
              extract: 'Jennifer Lawrence is an American actress.',
              thumbnail: { source: 'https://upload.wikimedia.org/wikipedia/commons/c/cd/JL.jpg' },
              content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Jennifer_Lawrence' } },
            },
          ],
        },
      ],
      holidays: [
        { text: 'Independence Day (India), national holiday celebrating independence in 1947.' },
      ],
    })) as typeof fetch;

  const cache = new TtlCache<unknown>({ maxEntries: 10, maxStaleMs: 5000 });
  const res = await getBirthdayDiscovery('1995-08-15', { cache, fetchImpl: mockFetch });

  assert.equal(res.monthDay, '08-15');
  assert.equal(res.displayDayMonth, '15 August');
  assert.equal(res.indiaEvents.length, 1);
  assert.equal(res.indiaEvents[0]?.year, 1947);
  assert.equal(res.indiaEvents[0]?.category, 'independence');
  assert.equal(res.worldEvents.length, 2);
  assert.equal(res.indianBirthdays.length, 1);
  assert.equal(res.indianBirthdays[0]?.name, 'Sri Aurobindo');
  assert.equal(res.indianBirthdays[0]?.birthYear, 1872); // Any year matching 15 Aug!
  assert.equal(res.internationalBirthdays.length, 1);
  assert.equal(res.internationalBirthdays[0]?.name, 'Jennifer Lawrence');
  assert.equal(res.indianCulture.sakaDate.formatted, '24 Shravana 1917 Saka');
  assert.ok(res.indianCulture.observances.some((o) => o.name.includes('Independence Day')));

  // Recomputing cache hit for a DIFFERENT birth year updates Saka year accurately!
  const hit2006 = await getBirthdayDiscovery('2006-08-15', { cache, fetchImpl: mockFetch });
  assert.equal(hit2006.cache, 'hit');
  assert.equal(hit2006.indianCulture.sakaDate.year, 1928);
});

test('getBirthdayDiscovery preserves initials/titles and deduplicates same-year overlapping events & observances', async () => {
  const mockFetch = (async () =>
    jsonResponse({
      selected: [
        {
          year: 1968,
          text: 'Families of striking Dalit workers were massacred in Kilvenmani, India.',
          pages: [{ titles: { normalized: 'Dalit' } }],
        },
        {
          year: 1968,
          text: 'Kilvenmani massacre: Forty-four Dalits are killed in Kilvenmani, Tamil Nadu.',
          pages: [{ titles: { normalized: 'Kilvenmani massacre' } }],
        },
      ],
      events: [
        {
          year: 1927,
          text: 'B. R. Ambedkar led the Mahad Satyagraha in Maharashtra, India.',
          pages: [{ titles: { normalized: 'B. R. Ambedkar' } }],
        },
      ],
      births: [
        {
          year: 1891,
          text: 'Sampurnanand, Indian educator and politician',
          pages: [
            {
              titles: { normalized: 'Sampurnanand' },
              extract: 'Dr. Sampurnanand was an Indian politician and teacher who served as Chief Minister.',
            },
          ],
        },
      ],
      holidays: [
        { text: 'Good Governance Day, observed in India annually on 25 December.' },
      ],
    })) as typeof fetch;

  const res = await getBirthdayDiscovery('2006-12-25', { cache: new TtlCache(), fetchImpl: mockFetch });
  // Kilvenmani 1968 duplicates collapsed to 1 + 1927 Ambedkar = 2 total India events
  assert.equal(res.indiaEvents.length, 2);
  const ambedkar = res.indiaEvents.find((e) => e.year === 1927);
  assert.ok(ambedkar && ambedkar.description.includes('Mahad Satyagraha'), ambedkar?.description);
  assert.ok(
    res.indianBirthdays[0]?.fact.includes('Indian politician'),
    res.indianBirthdays[0]?.fact,
  );
  // Only ONE Good Governance Day observance (no duplicate!)
  const ggdCount = res.indianCulture.observances.filter((o) =>
    o.name.toLowerCase().includes('good governance day'),
  ).length;
  assert.equal(ggdCount, 1);
});

test('getYearProfile fetches India population (IND) and parses India incumbents & milestones', async () => {
  const mockFetch = (async (url: string | URL | Request) => {
    const u = String(url);
    if (u.includes('/country/IND/')) {
      return jsonResponse([{}, [{ value: 1172878890, date: '2006' }]]);
    }
    if (u.includes('/country/WLD/')) {
      return jsonResponse([{}, [{ value: 6659606683, date: '2006' }]]);
    }
    if (u.includes('prop=sections') && u.includes('2006+in+India')) {
      return jsonResponse({ parse: { sections: [{ index: '3', line: 'Events' }] } });
    }
    if (u.includes('section=3') && u.includes('2006+in+India')) {
      return jsonResponse({
        parse: {
          wikitext: {
            '*': '* [[ISRO]] launches the [[INSAT-4C]] communication satellite.\n* [[India national cricket team|India]] wins a historic Test series abroad.',
          },
        },
      });
    }
    if (u.includes('2006+in+India')) {
      return jsonResponse({
        query: {
          pages: {
            '1': {
              title: '2006 in India',
              extract:
                '== Incumbents ==\nPresident of India: A.P.J. Abdul Kalam\nPrime Minister of India: Manmohan Singh\n',
            },
          },
        },
      });
    }
    return jsonResponse({ query: { pages: {} } });
  }) as typeof fetch;

  const profile = await getYearProfile('2006-12-25', { cache: new TtlCache(), fetchImpl: mockFetch });
  assert.equal(profile.indiaPopulation.value, 1172878890);
  assert.match(profile.indiaPopulation.formattedValue ?? '', /1\.17 billion/);
  assert.equal(profile.indiaProfile?.president, 'A.P.J. Abdul Kalam');
  assert.equal(profile.indiaProfile?.primeMinister, 'Manmohan Singh');
  assert.equal(profile.indiaProfile?.highlights.length, 2);
});

test('Express /api/v1/birthday-discovery rejects invalid dates with structured 400 error', async () => {
  const app = createApp();
  const server = app.listen(0);
  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    const res = await fetch(`${baseUrl}/api/v1/birthday-discovery?date=2023-02-29`);
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'VALIDATION_ERROR');
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
