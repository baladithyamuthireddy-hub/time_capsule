import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import { createApp } from '../app.ts';
import { TtlCache } from '../lib/cache.ts';
import { UpstreamHttpError } from '../lib/httpClient.ts';
import { getBirthdayDiscovery } from '../services/indiaDiscoveryService.ts';
import { getMusicForYear } from '../services/musicService.ts';
import { getNasaSpaceData } from '../services/nasaService.ts';
import { geocodeLocation, getHistoricalWeather } from '../services/openMeteoService.ts';
import { getYearProfile } from '../services/yearProfileService.ts';

const failingFetch = (async () => new Response('upstream unavailable', { status: 503 })) as typeof fetch;

test('All 5 external APIs handle total upstream 503 failure gracefully without crashing or leaking secrets', async () => {
  // 1. NASA: throws structured UpstreamHttpError (HTTP 502) when BOTH APOD & Image Library are down (no api_key leaked)
  await assert.rejects(
    () => getNasaSpaceData('2006-12-25', { cache: new TtlCache(), fetchImpl: failingFetch }),
    (err: unknown) =>
      err instanceof UpstreamHttpError &&
      !err.message.includes('api_key=') &&
      err.serviceName === 'NASA APIs',
  );

  // 2. Wikimedia Birthday Discovery: rejects with structured UpstreamHttpError (HTTP 502)
  await assert.rejects(
    () => getBirthdayDiscovery('2006-12-25', { cache: new TtlCache(), fetchImpl: failingFetch }),
    (err: unknown) => err instanceof UpstreamHttpError && err.kind === 'http_error',
  );

  // 3. Open-Meteo Weather & Geocoding: rejects cleanly with UpstreamHttpError
  await assert.rejects(
    () => getHistoricalWeather('2006-12-25', 16.3, 80.45, { cache: new TtlCache(), fetchImpl: failingFetch }),
    (err: unknown) => err instanceof UpstreamHttpError,
  );
  await assert.rejects(
    () => geocodeLocation('Guntur', 6, { cache: new TtlCache(), fetchImpl: failingFetch }),
    (err: unknown) => err instanceof UpstreamHttpError,
  );

  // 4. World Bank + Wikipedia Year Profile: degrades gracefully with unavailableReason
  const year = await getYearProfile('2006-12-25', { cache: new TtlCache(), fetchImpl: failingFetch });
  assert.equal(year.worldPopulation.value, null);
  assert.equal(year.indiaPopulation.value, null);
  assert.ok(year.worldPopulation.unavailableReason);
  assert.ok(year.indiaPopulation.unavailableReason);

  // 5. Apple Music / iTunes: degrades cleanly to empty arrays without throwing
  const music = await getMusicForYear(2006, { cache: new TtlCache(), fetchImpl: failingFetch });
  assert.deepEqual(music.indianTracks, []);
  assert.deepEqual(music.internationalTracks, []);
});

test('Production Express security: trust proxy, GET-only CORS, Helmet headers, safe 404 without reflected URL', async () => {
  const app = createApp();
  assert.equal(app.get('trust proxy'), 1);

  const server = app.listen(0);
  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    // 1. Disallowed cross-origin request receives NO Access-Control-Allow-Origin header
    const badCors = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://evil.example.com' },
    });
    assert.equal(badCors.headers.get('access-control-allow-origin'), null);

    // 2. Security headers present & x-powered-by hidden
    assert.equal(badCors.headers.get('x-powered-by'), null);
    assert.equal(badCors.headers.get('x-content-type-options'), 'nosniff');
    assert.ok(badCors.headers.get('ratelimit-limit'));

    // 3. 404 does NOT reflect attacker-controlled URL path
    const notFound = await fetch(`${baseUrl}/api/does-not-exist-<script>alert(1)</script>`);
    assert.equal(notFound.status, 404);
    const bodyText = await notFound.text();
    assert.equal(bodyText.includes('script'), false);
    const parsed = JSON.parse(bodyText) as { error: { code: string; message: string } };
    assert.equal(parsed.error.code, 'NOT_FOUND');

    // 4. Preflight denies mutating HTTP methods
    const preflight = await fetch(`${baseUrl}/api/v1/music?year=2006`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:5173',
        'Access-Control-Request-Method': 'DELETE',
      },
    });
    const allowedMethods = preflight.headers.get('access-control-allow-methods') ?? '';
    assert.equal(allowedMethods.includes('DELETE'), false);
    assert.equal(allowedMethods.includes('POST'), false);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
