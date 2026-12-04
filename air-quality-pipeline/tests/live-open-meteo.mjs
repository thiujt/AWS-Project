import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { run } from '../src/ingest/app.mjs';
import { buildUrl, HOURLY_VARS } from '../src/ingest/client.mjs';
import { CITIES } from '../src/ingest/cities.mjs';
import { addDays, vnParts } from '../src/ingest/time.mjs';
import { CONFIG, fakeFetch, makeDeps } from './helpers.mjs';

// Explicit live check for Phase 1. npm test runs only offline *.test.mjs files.
const curl = process.platform === 'win32' ? 'curl.exe' : 'curl';
const now = new Date();
const local = vnParts(now);
const endDate = addDays(local.date, -2);
const startDate = addDays(endDate, -89);
const historical = { startDate, endDate };
const hanoi = CITIES.find(({ id }) => id === 'hanoi');

function request(city, range) {
  const result = execFileSync(curl, [
    '--silent', '--show-error', '--retry', '1', '--max-time', '30',
    '--write-out', '\n%{http_code}', String(buildUrl(city, range)),
  ], { encoding: 'utf8' });
  const separator = result.lastIndexOf('\n');
  return { status: Number(result.slice(separator + 1)), api: JSON.parse(result.slice(0, separator)) };
}

function checkResponse({ kind, city, range, days }) {
  const { status, api } = request(city, range);
  const row = { case: kind, city: city.id, status, range };
  if (kind === 'past93' && status === 400) {
    assert.match(api.reason, /past_days/i);
    console.log(JSON.stringify({ ...row, reason: api.reason }));
    return;
  }

  assert.equal(status, 200, JSON.stringify(row));
  assert.equal(api.utc_offset_seconds, 25200);
  assert.equal(api.timezone, 'Asia/Ho_Chi_Minh');
  const times = api.hourly.time;
  assert.equal(times.length, days * 24);
  const firstDay = range.startDate ?? addDays(local.date, -range.pastDays);
  const lastDay = range.endDate ?? local.date;
  assert.equal(times[0], `${firstDay}T00:00`);
  assert.equal(times.at(-1), `${lastDay}T23:00`);
  for (const [index, time] of times.entries()) {
    assert.match(time, /^\d{4}-\d{2}-\d{2}T\d{2}:00$/);
    if (index > 0) assert.equal(Date.parse(`${time}+07:00`) - Date.parse(`${times[index - 1]}+07:00`), 3_600_000);
  }
  for (const field of HOURLY_VARS) {
    assert.equal(api.hourly[field].length, times.length);
    assert.ok(api.hourly[field].every((value) => value === null || (Number.isFinite(value) && value >= 0)), field);
    assert.equal(api.hourly_units[field], field === 'us_aqi' ? 'USAQI' : 'μg/m³');
  }
  const numericAqi = api.hourly.us_aqi.filter(Number.isFinite).length;
  assert.ok(numericAqi > 0);
  console.log(JSON.stringify({
    ...row, hours: times.length, first: times[0], last: times.at(-1),
    timezone: api.timezone, offsetSeconds: api.utc_offset_seconds, numericAqi,
  }));
  return api;
}

console.log(JSON.stringify({ testedAt: now.toISOString() }));
const cases = [
  ...CITIES.map((city) => ({ kind: 'hourly', city, range: { pastDays: 7, forecastDays: 1 }, days: 8 })),
  ...CITIES.map((city) => ({ kind: 'backfill90', city, range: historical, days: 90 })),
  { kind: 'archive', city: hanoi, range: { startDate: '2025-01-01', endDate: '2025-01-02' }, days: 2 },
  { kind: 'longExplicit', city: hanoi, range: { startDate: addDays(endDate, -119), endDate }, days: 120 },
  { kind: 'past92', city: hanoi, range: { pastDays: 92, forecastDays: 1 }, days: 93 },
  { kind: 'past93', city: hanoi, range: { pastDays: 93, forecastDays: 1 }, days: 94 },
];
const responses = new Map(cases.map((entry) => [`${entry.kind}/${entry.city.id}`, checkResponse(entry)]));

const hourly = makeDeps({ now, fetchImpl: fakeFetch((city) => responses.get(`hourly/${city.id}`)) });
const hourlyResult = await run({ mode: 'hourly' }, hourly.deps);
assert.equal(hourlyResult.citiesOk, CITIES.length);
const dashboard = JSON.parse(hourly.storage.objects.get(`${CONFIG.webBucket}/${CONFIG.dashboardKey}`).body);
assert.equal(dashboard.schemaVersion, 1);
assert.deepEqual(dashboard.cities.map(({ city }) => city), CITIES.map(({ id }) => id));
assert.ok(dashboard.cities.every(({ series }) => series.every(({ t }) => t <= local.isoHour)));

const backfill = makeDeps({ now, fetchImpl: fakeFetch((city) => responses.get(`backfill90/${city.id}`)) });
const backfillResult = await run({ mode: 'backfill', start_date: startDate, end_date: endDate }, backfill.deps);
assert.equal(backfillResult.filesWritten, CITIES.length * 90);
for (const { body } of backfill.storage.objects.values()) assert.equal(body.trimEnd().split('\n').length, 24);
console.log(JSON.stringify({ hourlyResult, dashboardVersion: dashboard.schemaVersion, backfillResult, backfillHoursPerPartition: 24 }));
