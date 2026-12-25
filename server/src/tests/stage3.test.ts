import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import { createApp } from '../app.ts';
import { TtlCache } from '../lib/cache.ts';
import { fetchJson, UpstreamHttpError } from '../lib/httpClient.ts';
import {
  earthquakesQuerySchema,
  geocodeQuerySchema,
  isoDateSchema,
  weatherQuerySchema,
} from '../schemas/queries.ts';
import { getNasaSpaceData } from '../services/nasaService.ts';
import {
  degreesToCompass,
  geocodeLocation,
  getHistoricalWeather,
  getWmoConditionLabel,
} from '../services/openMeteoService.ts';
import { getEarthquakesForDate } from '../services/usgsService.ts';
import { getOnThisDayHistory } from '../services/wikimediaService.ts';
import { getWikiImage } from '../services/mediaService.ts';
import { getYearProfile } from '../services/yearProfileService.ts';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('Zod schemas validate dates, leap years, coordinates, and geocode queries', () => {
  assert.equal(isoDateSchema.safeParse('2024-02-29').success, true);
  assert.equal(isoDateSchema.safeParse('2023-02-29').success, false);
  assert.equal(isoDateSchema.safeParse('1899-12-31').success, false);
  assert.equal(isoDateSchema.safeParse('2099-01-01').success, false);
  assert.equal(isoDateSchema.safeParse('invalid').success, false);

  assert.equal(weatherQuerySchema.safeParse({ date: '2024-06-01', lat: 19.07, lon: 72.87 }).success, true);
  assert.equal(weatherQuerySchema.safeParse({ date: '2024-06-01', lat: 99, lon: 72.87 }).success, false);
  assert.equal(geocodeQuerySchema.safeParse({ q: 'a' }).success, false);
  assert.equal(earthquakesQuerySchema.safeParse({ date: '2024-06-01', lat: 10 }).success, false);
});

test('TtlCache handles fresh hit, stale fallback, expiration, and max-entry eviction', () => {
  const cache = new TtlCache<string>({ maxEntries: 2, maxStaleMs: 500 });
  cache.set('k1', 'v1', 100, 1000);
  assert.deepEqual(cache.get('k1', 1050), { hit: 'fresh', value: 'v1', createdAt: 1000 });
  assert.deepEqual(cache.get('k1', 1200), { hit: 'stale', value: 'v1', createdAt: 1000 });
  assert.deepEqual(cache.get('k1', 1700), { hit: 'miss' });

  cache.set('a', '1', 1000, 0);
  cache.set('b', '2', 1000, 0);
  cache.set('c', '3', 1000, 0);
  assert.equal(cache.size, 2);
  assert.equal(cache.get('a', 10).hit, 'miss');
  assert.equal(cache.get('c', 10).hit, 'fresh');
});

test('fetchJson retries transient 503 errors and throws timeout errors cleanly', async () => {
  let calls = 0;
  const mockRetryFetch = (async () => {
    calls++;
    if (calls === 1) return jsonResponse({ error: 'busy' }, 503);
    return jsonResponse({ ok: true }, 200);
  }) as typeof fetch;

  const data = await fetchJson<{ ok: boolean }>('https://example.test/api', {
    serviceName: 'Mock API',
    retries: 1,
    retryDelayMs: 5,
    fetchImpl: mockRetryFetch,
  });
  assert.equal(data.ok, true);
  assert.equal(calls, 2);

  const mockTimeoutFetch = ((_url: string | URL | Request, init?: RequestInit) =>
    new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => {
        reject(new DOMException('The operation was aborted.', 'AbortError'));
      });
    })) as typeof fetch;

  await assert.rejects(
    () =>
      fetchJson('https://example.test/slow', {
        serviceName: 'Slow API',
        timeoutMs: 25,
        retries: 0,
        fetchImpl: mockTimeoutFetch,
      }),
    (err: unknown) => err instanceof UpstreamHttpError && err.kind === 'timeout',
  );
});

test('Open-Meteo weather handles pre-1940 honestly, caches hits, and serves stale on failure', async () => {
  const pre1940 = await getHistoricalWeather('1920-05-01', 19.07, 72.87);
  assert.equal(pre1940.status, 'unavailable');
  assert.equal(pre1940.dataKind, 'reanalysis-estimate');
  assert.match(pre1940.unavailableReason ?? '', /1940-01-01/);

  const cache = new TtlCache<unknown>({ maxEntries: 10, maxStaleMs: 5000 });
  let calls = 0;
  const mockFetch = (async () => {
    calls++;
    if (calls > 1) return new Response('down', { status: 503 });
    return jsonResponse({
      timezone: 'Asia/Kolkata',
      daily: {
        time: ['2024-07-01'],
        weather_code: [63],
        temperature_2m_mean: [27.5],
        temperature_2m_max: [29.8],
        temperature_2m_min: [25.6],
        precipitation_sum: [18.2],
        relative_humidity_2m_mean: [88],
        wind_speed_10m_max: [24.4],
        wind_direction_10m_dominant: [240],
      },
    });
  }) as typeof fetch;

  const first = await getHistoricalWeather('2024-07-01', 19.076, 72.8777, { cache, fetchImpl: mockFetch });
  assert.equal(first.status, 'available');
  assert.equal(first.cache, 'fresh-miss');
  assert.equal(first.metrics?.conditionLabel, 'Moderate rain');
  assert.equal(first.metrics?.windCompass, 'SW');

  const second = await getHistoricalWeather('2024-07-01', 19.076, 72.8777, { cache, fetchImpl: mockFetch });
  assert.equal(second.cache, 'hit');
  assert.equal(calls, 1);

  assert.equal(degreesToCompass(0), 'N');
  assert.equal(degreesToCompass(180), 'S');
  assert.equal(getWmoConditionLabel(0), 'Clear sky');

  // Geocoding normalization
  const geoFetch = (async () =>
    jsonResponse({
      results: [
        {
          id: 1,
          name: 'Kyoto',
          admin1: 'Kyoto',
          country: 'Japan',
          country_code: 'JP',
          latitude: 35.0116,
          longitude: 135.7681,
          timezone: 'Asia/Tokyo',
        },
      ],
    })) as typeof fetch;
  const geo = await geocodeLocation('Kyoto', 3, { cache: new TtlCache(), fetchImpl: geoFetch });
  assert.equal(geo.results.length, 1);
  assert.equal(geo.results[0]?.timeZone, 'Asia/Tokyo');
});

test('NASA service falls back gracefully on pre-1995 dates and APOD 429 rate limits without leaking key', async () => {
  const preApodFetch = (async (url: string | URL | Request) => {
    assert.ok(String(url).includes('images-api.nasa.gov'));
    return jsonResponse({
      collection: {
        items: [
          {
            data: [
              {
                nasa_id: 'AS11-40-5874',
                title: 'Apollo 11 Lunar Surface',
                description: 'Astronaut on the Moon.',
                date_created: '1969-07-20T00:00:00Z',
                center: 'JSC',
              },
            ],
            links: [
              {
                href: 'https://images-assets.nasa.gov/image/AS11-40-5874/preview.jpg',
                rel: 'preview',
                render: 'image',
              },
            ],
          },
        ],
      },
    });
  }) as typeof fetch;

  const pre1995 = await getNasaSpaceData('1969-07-20', {
    cache: new TtlCache(),
    fetchImpl: preApodFetch,
  });
  assert.equal(pre1995.apod, null);
  assert.match(pre1995.apodNotice ?? '', /1995-06-16/);
  assert.equal(pre1995.media.length, 1);
  assert.equal(pre1995.media[0]?.nasaId, 'AS11-40-5874');

  const rateLimitFetch = (async (url: string | URL | Request) => {
    if (String(url).includes('api.nasa.gov')) {
      return new Response('rate limit', { status: 429 });
    }
    return jsonResponse({ collection: { items: [] } });
  }) as typeof fetch;

  const limited = await getNasaSpaceData('2024-04-08', {
    cache: new TtlCache(),
    fetchImpl: rateLimitFetch,
  });
  assert.equal(limited.apod, null);
  assert.match(limited.apodNotice ?? '', /rate limit/i);
  assert.equal(JSON.stringify(limited).includes('api_key='), false);
});

test('Wikimedia service sends descriptive User-Agent and builds valid article links', async () => {
  let seenUserAgent = '';
  const mockFetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    const headers = init?.headers as Record<string, string> | undefined;
    seenUserAgent = headers?.['User-Agent'] ?? '';
    return jsonResponse({
      selected: [
        {
          year: 1969,
          text: 'Apollo 11 lunar module Eagle lands on the Moon.',
          pages: [
            {
              titles: { normalized: 'Apollo 11' },
              extract: 'Apollo 11 was the American spaceflight that landed humans on the Moon.',
              content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Apollo_11' } },
            },
          ],
        },
      ],
      births: [{ year: 1980, text: 'Example Person', pages: [] }],
      deaths: [],
    });
  }) as typeof fetch;

  const history = await getOnThisDayHistory('2024-07-20', {
    cache: new TtlCache(),
    fetchImpl: mockFetch,
  });
  assert.ok(seenUserAgent.includes('TimeCapsuleApp/'));
  assert.equal(history.events.length, 1);
  assert.equal(history.scienceAndSpace.length, 1);
  assert.equal(history.scienceAndSpace[0]?.category, 'space');
  assert.equal(history.source.url, 'https://en.wikipedia.org/wiki/July_20');
});

test('USGS service normalizes GeoJSON events with depth, coordinates, and original links', async () => {
  const mockFetch = (async () =>
    jsonResponse({
      metadata: { count: 1 },
      features: [
        {
          id: 'us7000abc',
          properties: {
            mag: 5.4,
            place: '12 km NE of Example City',
            time: Date.UTC(2024, 3, 8, 10, 15, 0),
            tsunami: 0,
            url: 'https://earthquake.usgs.gov/earthquakes/eventpage/us7000abc/executive',
          },
          geometry: { coordinates: [140.12, 35.67, 42.5] },
        },
      ],
    })) as typeof fetch;

  const eq = await getEarthquakesForDate('2024-04-08', {
    cache: new TtlCache(),
    fetchImpl: mockFetch,
  });
  assert.equal(eq.mode, 'global');
  assert.equal(eq.items.length, 1);
  assert.equal(eq.items[0]?.magnitude, 5.4);
  assert.equal(eq.items[0]?.depthKm, 42.5);
  assert.equal(eq.items[0]?.latitude, 35.67);
  assert.equal(eq.items[0]?.longitude, 140.12);
  assert.match(eq.note, /missing records do not guarantee/i);
});

test('Express /api/v1 routes return structured 400 errors for invalid inputs', async () => {
  const app = createApp();
  const server = app.listen(0);
  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { stage: number; status: string };
    assert.equal(healthJson.status, 'ok');
    assert.equal(healthJson.stage, 9);

    const badYear = await fetch(`${baseUrl}/api/v1/year-profile?date=2099-01-01`);
    assert.equal(badYear.status, 400);

    const badTrend = await fetch(`${baseUrl}/api/v1/weather-trend?date=2099-01-01&lat=19&lon=72`);
    assert.equal(badTrend.status, 400);

    const badWeather = await fetch(`${baseUrl}/api/v1/weather?date=2099-01-01&lat=19&lon=72`);
    assert.equal(badWeather.status, 400);
    const badWeatherBody = (await badWeather.json()) as { error: { code: string } };
    assert.equal(badWeatherBody.error.code, 'VALIDATION_ERROR');

    const badGeo = await fetch(`${baseUrl}/api/v1/geocode?q=x`);
    assert.equal(badGeo.status, 400);

    const badEq = await fetch(`${baseUrl}/api/v1/earthquakes?date=2023-02-29`);
    assert.equal(badEq.status, 400);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('Year profile service parses World Bank population and Wikipedia year sections cleanly', async () => {
  const mockFetch = (async (url: string | URL | Request) => {
    const u = String(url);
    if (u.includes('worldbank.org')) {
      return jsonResponse([{}, [{ value: 6659606683, date: '2006' }]]);
    }
    return jsonResponse({
      query: {
        pages: {
          '123': {
            title: '2006 in film',
            extract:
              "Pirates of the Caribbean: Dead Man's Chest was the highest-grossing film of 2006.\n\n== Notable releases ==\nThe Departed won the Academy Award for Best Picture at the 79th Academy Awards.",
          },
        },
      },
    });
  }) as typeof fetch;

  const profile = await getYearProfile('2006-12-25', {
    cache: new TtlCache(),
    fetchImpl: mockFetch,
  });
  assert.equal(profile.year, 2006);
  assert.equal(profile.worldPopulation.value, 6659606683);
  assert.match(profile.worldPopulation.formattedValue ?? '', /6\.66 billion/);
  assert.ok(profile.entertainment.film);
  assert.match(profile.entertainment.film.summary, /Dead Man's Chest/);
  assert.ok(profile.entertainment.film.highlights.length >= 1);

  const pre1960 = await getYearProfile('1955-05-01', {
    cache: new TtlCache(),
    fetchImpl: mockFetch,
  });
  assert.equal(pre1960.worldPopulation.value, null);
  assert.match(pre1960.worldPopulation.unavailableReason ?? '', /1960/);
});

test('getWikiImage fetches licensed thumbnail, upgrades width, caches hit, and rejects non-https URLs', async () => {
  let calls = 0;
  const cache = new TtlCache<unknown>({ maxEntries: 10, maxStaleMs: 5000 });
  const mockFetch = (async () => {
    calls++;
    return jsonResponse({
      title: 'Snowy owl',
      description: 'Species of bird',
      extract: 'The snowy owl is a large, white owl of the true owl family.',
      thumbnail: { source: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/330px-Snowy_owl.jpg' },
      content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Snowy_owl' } },
    });
  }) as typeof fetch;

  const first = await getWikiImage('Snowy owl', { cache, fetchImpl: mockFetch });
  assert.equal(first.cache, 'fresh-miss');
  assert.equal(first.title, 'Snowy owl');
  assert.equal(
    first.imageUrl,
    'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/330px-Snowy_owl.jpg',
  );

  const second = await getWikiImage('Snowy_owl', { cache, fetchImpl: mockFetch });
  assert.equal(second.cache, 'hit');
  assert.equal(calls, 1);

  const insecureFetch = (async () =>
    jsonResponse({
      title: 'Test',
      thumbnail: { source: 'http://insecure.example.com/img.jpg' },
      content_urls: { desktop: { page: 'javascript:alert(1)' } },
    })) as typeof fetch;

  const sanitized = await getWikiImage('Test', { cache: new TtlCache(), fetchImpl: insecureFetch });
  assert.equal(sanitized.imageUrl, null);
  assert.match(sanitized.pageUrl, /^https:\/\/en\.wikipedia\.org\/wiki\/Test$/);
});

test('getYearProfile parses featuredMovies from lead wikitext and verifies film summaries', async () => {
  const mockFetch = (async (url: string | URL | Request) => {
    const u = String(url);
    if (u.includes('worldbank.org')) {
      return jsonResponse([{}, [{ value: 6659606683, date: '2006' }]]);
    }
    if (u.includes('action=parse')) {
      return jsonResponse({
        parse: {
          wikitext: {
            '*': "Notable films included ''[[The Departed]]'', ''[[Academy Awards]]'', and ''[[Pan's Labyrinth]]''.",
          },
        },
      });
    }
    if (u.includes('rest_v1/page/summary/The_Departed')) {
      return jsonResponse({
        title: 'The Departed',
        description: '2006 crime thriller film',
        extract: 'The Departed is a 2006 American crime thriller film directed by Martin Scorsese.',
        thumbnail: { source: 'https://upload.wikimedia.org/wikipedia/en/5/50/Departedposter.jpg' },
        content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/The_Departed' } },
      });
    }
    if (u.includes("rest_v1/page/summary/Pan's_Labyrinth")) {
      return jsonResponse({
        title: "Pan's Labyrinth",
        description: '2006 dark fantasy film',
        extract: "Pan's Labyrinth is a 2006 dark fantasy film written and directed by Guillermo del Toro.",
        content_urls: { desktop: { page: "https://en.wikipedia.org/wiki/Pan's_Labyrinth" } },
      });
    }
    return jsonResponse({ query: { pages: {} } });
  }) as typeof fetch;

  const profile = await getYearProfile('2006-12-25', { cache: new TtlCache(), fetchImpl: mockFetch });
  assert.equal(profile.featuredMovies.length, 2);
  assert.equal(profile.featuredMovies[0]?.title, 'The Departed');
  assert.ok(profile.featuredMovies[0]?.posterUrl);
  assert.equal(profile.featuredMovies[1]?.title, "Pan's Labyrinth");
});
