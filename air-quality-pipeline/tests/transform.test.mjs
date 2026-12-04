import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CITIES, findCity } from '../src/ingest/cities.mjs';
import {
  ValidationError,
  expectedHours,
  groupByDate,
  isDayComplete,
  rawKey,
  toJsonl,
  toRecords,
} from '../src/ingest/transform.mjs';
import { makeApi } from './helpers.mjs';

const city = CITIES[0];
const opts = { notAfterLocal: '2026-12-02T10:00', ingestedAt: '2026-12-02T03:05:00Z' };

test('converts a real Open-Meteo response and drops forecast hours', () => {
  const api = JSON.parse(readFileSync(new URL('./fixtures/hanoi-sample.json', import.meta.url)));
  const lastHour = api.hourly.time.at(-1);
  const cutoff = api.hourly.time.at(-14); // pretend "now" is 13 hours before the end of the response
  const records = toRecords(api, findCity('hanoi'), { notAfterLocal: cutoff, ingestedAt: 'x' });
  assert.ok(records.length > 100);
  assert.equal(records.at(-1).ts_local, cutoff);
  assert.ok(records.every((r) => r.ts_local <= cutoff && r.ts_local !== lastHour));
  assert.equal(records[0].city, 'hanoi');
  assert.equal(typeof records[0].us_aqi, 'number');
});

test('builds flat records with UTC time and local hour', () => {
  const records = toRecords(makeApi({ startDate: '2026-12-02', days: 1 }), city, opts);
  assert.equal(records.length, 11); // 00:00..10:00
  assert.deepEqual(
    { ts_local: records[8].ts_local, ts_utc: records[8].ts_utc, local_hour: records[8].local_hour },
    { ts_local: '2026-12-02T08:00', ts_utc: '2026-12-02T01:00:00Z', local_hour: 8 },
  );
});

test('rejects negative values and mismatched arrays', () => {
  const negative = makeApi({ startDate: '2026-12-02', days: 1, pm25: (i) => (i === 3 ? -1 : 5) });
  assert.throws(() => toRecords(negative, city, opts), ValidationError);

  const mismatch = makeApi({ startDate: '2026-12-02', days: 1 });
  mismatch.hourly.ozone.pop();
  assert.throws(() => toRecords(mismatch, city, opts), /ozone/);

  assert.throws(() => toRecords({}, city, opts), /hourly.time/);
});

test('skips hours where every value is null but keeps partial nulls', () => {
  const api = makeApi({ startDate: '2026-12-02', days: 1 });
  for (const key of Object.keys(api.hourly)) if (key !== 'time') api.hourly[key][2] = null;
  api.hourly.ozone[3] = null;
  const records = toRecords(api, city, opts);
  assert.equal(records.length, 10);
  assert.equal(records.find((r) => r.local_hour === 3).ozone, null);
});

test('rejects impossible dates and off-hour timestamps before converting to UTC', () => {
  for (const timestamp of ['2026-11-31T00:00', '2026-12-01T24:00', '2026-12-02T00:30']) {
    const api = makeApi({ startDate: '2026-12-02', days: 1 });
    api.hourly.time[0] = timestamp;
    assert.throws(() => toRecords(api, city, opts), /invalid time at index 0/);
  }
});

test('rejects repeated local hours before they can count toward completeness', () => {
  const api = makeApi({ startDate: '2026-12-02', days: 1 });
  api.hourly.time[1] = api.hourly.time[0];
  assert.throws(() => toRecords(api, city, opts), /duplicate time 2026-12-02T00:00/);
});

test('day completeness: yesterday needs 24 hours, today allows 2 hours lag', () => {
  const now = { date: '2026-12-02', hour: 10 };
  assert.equal(expectedHours('2026-12-01', now), 24);
  assert.equal(expectedHours('2026-12-02', now), 9);
  assert.equal(expectedHours('2026-12-02', { date: '2026-12-02', hour: 0 }), 1);
  assert.ok(!isDayComplete([], '2026-12-02', now));
  assert.ok(isDayComplete(Array(9).fill({}), '2026-12-02', now));
  assert.ok(!isDayComplete(Array(23).fill({}), '2026-12-01', now));
});

test('groups by local date and serialises as JSON Lines', () => {
  const records = toRecords(makeApi({ startDate: '2026-12-01', days: 2 }), city, opts);
  const byDate = groupByDate(records);
  assert.deepEqual([...byDate.keys()], ['2026-12-01', '2026-12-02']);
  assert.equal(byDate.get('2026-12-01').length, 24);
  const jsonl = toJsonl(byDate.get('2026-12-02'));
  assert.equal(jsonl.trim().split('\n').length, 11);
  assert.equal(rawKey('hcm', '2026-12-02'), 'raw/air_quality/city=hcm/dt=2026-12-02/data.jsonl');
});
