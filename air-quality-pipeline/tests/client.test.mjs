import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ApiError, buildUrl, fetchAirQuality } from '../src/ingest/client.mjs';
import { CITIES } from '../src/ingest/cities.mjs';

const city = CITIES[0];
const noSleep = async () => {};

test('buildUrl uses past_days for hourly and dates for backfill', () => {
  const hourly = buildUrl(city, { pastDays: 7, forecastDays: 1 });
  assert.equal(hourly.searchParams.get('past_days'), '7');
  assert.equal(hourly.searchParams.get('timezone'), 'Asia/Ho_Chi_Minh');
  const backfill = buildUrl(city, { startDate: '2026-09-01', endDate: '2026-09-30' });
  assert.equal(backfill.searchParams.get('start_date'), '2026-09-01');
  assert.equal(backfill.searchParams.has('past_days'), false);
});

test('retries once on HTTP 500 then succeeds', async () => {
  let calls = 0;
  const fetchImpl = async () => (++calls === 1 ? new Response('oops', { status: 500 }) : Response.json({ ok: 1 }));
  assert.deepEqual(await fetchAirQuality(city, { pastDays: 7 }, { fetchImpl, sleep: noSleep }), { ok: 1 });
  assert.equal(calls, 2);
});

test('an HTTP 429 is retried once and preserves its status if the API is still throttling', async () => {
  let calls = 0;
  const delays = [];
  const fetchImpl = async () => {
    calls++;
    return Response.json({ reason: 'Rate limited' }, { status: 429 });
  };
  await assert.rejects(fetchAirQuality(city, { pastDays: 7 }, { fetchImpl, sleep: async (ms) => delays.push(ms) }), {
    name: 'ApiError', status: 429, retryable: true,
  });
  assert.equal(calls, 2);
  assert.deepEqual(delays, [500]);
});

test('does not retry HTTP 400 and surfaces the API reason', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls++;
    return Response.json({ error: true, reason: 'End-date must be larger' }, { status: 400 });
  };
  await assert.rejects(fetchAirQuality(city, { pastDays: 7 }, { fetchImpl, sleep: noSleep }), (err) => {
    assert.ok(err instanceof ApiError);
    assert.equal(err.status, 400);
    assert.match(err.message, /End-date/);
    return true;
  });
  assert.equal(calls, 1);
});

test('gives up after retries on repeated timeouts', async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls++;
    throw new DOMException('timed out', 'TimeoutError');
  };
  await assert.rejects(fetchAirQuality(city, { pastDays: 7 }, { fetchImpl, sleep: noSleep, retries: 1 }), /timed out/);
  assert.equal(calls, 2);
});

test('retries a DNS failure and returns the recovered hourly response', async () => {
  const hourly = { time: ['2026-12-02T10:00'], us_aqi: [84] };
  const delays = [];
  let calls = 0;
  const fetchImpl = async () => {
    if (++calls === 1) throw new TypeError('getaddrinfo ENOTFOUND');
    return Response.json({ hourly });
  };

  const response = await fetchAirQuality(city, { pastDays: 7 }, { fetchImpl, sleep: async (ms) => delays.push(ms) });
  assert.deepEqual(response.hourly, hourly);
  assert.equal(calls, 2);
  assert.deepEqual(delays, [500]);
});
