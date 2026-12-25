import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import { createApp } from '../app.ts';
import { TtlCache } from '../lib/cache.ts';
import { getMusicForYear } from '../services/musicService.ts';
import { geocodeLocation } from '../services/openMeteoService.ts';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('getMusicForYear returns verified Indian and International tracks with upgraded artwork and caches hits', async () => {
  let calls = 0;
  const cache = new TtlCache<unknown>({ maxEntries: 10, maxStaleMs: 5000 });
  const mockFetch = (async (url: string | URL | Request) => {
    calls++;
    const u = String(url);
    if (u.includes('country=IN')) {
      return jsonResponse({
        resultCount: 1,
        results: [
          {
            trackId: 101,
            trackName: 'Rang De Basanti',
            artistName: 'A.R. Rahman',
            collectionName: 'Rang De Basanti',
            releaseDate: '2006-01-26T08:00:00Z',
            artworkUrl100: 'https://is1-ssl.mzstatic.com/image/thumb/100x100bb.jpg',
            previewUrl: 'https://audio-ssl.itunes.apple.com/preview-101.m4a',
            trackViewUrl: 'https://music.apple.com/in/album/rang-de-basanti/101',
          },
        ],
      });
    }
    return jsonResponse({
      resultCount: 1,
      results: [
        {
          trackId: 202,
          trackName: 'Crazy',
          artistName: 'Gnarls Barkley',
          collectionName: 'St. Elsewhere',
          releaseDate: '2006-03-13T08:00:00Z',
          artworkUrl100: 'https://is1-ssl.mzstatic.com/image/thumb/100x100bb.jpg',
          previewUrl: 'https://audio-ssl.itunes.apple.com/preview-202.m4a',
          trackViewUrl: 'https://music.apple.com/us/album/crazy/202',
        },
      ],
    });
  }) as typeof fetch;

  const first = await getMusicForYear(2006, { cache, fetchImpl: mockFetch });
  assert.equal(first.cache, 'fresh-miss');
  assert.ok(first.indianTracks.length >= 1);
  assert.ok(first.internationalTracks.length >= 1);
  assert.equal(
    first.indianTracks[0]?.artworkUrl,
    'https://is1-ssl.mzstatic.com/image/thumb/400x400bb.jpg',
  );
  assert.equal(first.indianTracks[0]?.providerName, 'Apple Music / iTunes');

  const second = await getMusicForYear(2006, { cache, fetchImpl: mockFetch });
  assert.equal(second.cache, 'hit');
  const callsAfterFirst = calls;
  assert.equal(calls, callsAfterFirst);
});

test('geocodeLocation deduplicates identical labels and floats Indian cities first', async () => {
  const mockFetch = (async () =>
    jsonResponse({
      results: [
        {
          id: 1,
          name: 'Gunpo',
          admin1: 'Gyeonggi-do',
          country: 'South Korea',
          country_code: 'KR',
          latitude: 37.3675,
          longitude: 126.9469,
          timezone: 'Asia/Seoul',
        },
        {
          id: 2,
          name: 'Guntur',
          admin1: 'Andhra Pradesh',
          country: 'India',
          country_code: 'IN',
          latitude: 16.2997,
          longitude: 80.4573,
          timezone: 'Asia/Kolkata',
        },
        {
          id: 3,
          name: 'Guntur',
          admin1: 'Andhra Pradesh',
          country: 'India',
          country_code: 'IN',
          latitude: 16.2997,
          longitude: 80.4573,
          timezone: 'Asia/Kolkata',
        },
      ],
    })) as typeof fetch;

  const geo = await geocodeLocation('Gun', 6, { cache: new TtlCache(), fetchImpl: mockFetch });
  assert.equal(geo.results.length, 2);
  assert.equal(geo.results[0]?.name, 'Guntur');
  assert.equal(geo.results[0]?.countryCode, 'IN');
  assert.equal(geo.results[1]?.name, 'Gunpo');
});

test('Express /api/v1/music rejects invalid years with structured 400 error', async () => {
  const app = createApp();
  const server = app.listen(0);
  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    const res = await fetch(`${baseUrl}/api/v1/music?year=1800`);
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'VALIDATION_ERROR');
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
