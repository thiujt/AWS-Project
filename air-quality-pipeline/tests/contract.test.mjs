import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { run } from '../src/ingest/app.mjs';
import { CITIES } from '../src/ingest/cities.mjs';
import { CONFIG, fakeFetch, makeApi, makeDeps } from './helpers.mjs';

const NOW = '2026-12-02T03:05:00Z';
const CITY_IDS = CITIES.map(({ id }) => id);
const POLLUTANTS = ['pm2_5', 'pm10', 'carbon_monoxide', 'nitrogen_dioxide', 'sulphur_dioxide', 'ozone'];
const AQI_CATEGORIES = ['good', 'moderate', 'usg', 'unhealthy', 'very_unhealthy', 'hazardous'];
const nullableMeasurement = (value) => value === null || (Number.isFinite(value) && value >= 0);

function assertFields(object, fields) {
  assert.deepEqual(Object.keys(object).sort(), [...fields].sort());
}

function assertUtcPair(local, utc) {
  assert.match(local, /^\d{4}-\d{2}-\d{2}T\d{2}:00$/);
  assert.match(utc, /Z$/);
  assert.equal(Date.parse(utc), Date.parse(`${local}+07:00`));
}

function assertDashboardV1(dashboard) {
  assertFields(dashboard, ['schemaVersion', 'generatedAt', 'source', 'windowDays', 'cities']);
  assert.equal(dashboard.schemaVersion, 1);
  assert.equal(dashboard.windowDays, 7);
  assert.match(dashboard.generatedAt, /Z$/);
  assert.ok(Number.isFinite(Date.parse(dashboard.generatedAt)));
  assert.equal(dashboard.source, 'Open-Meteo Air Quality API (CAMS model data)');
  assert.deepEqual(dashboard.cities.map(({ city }) => city), CITY_IDS);

  for (const city of dashboard.cities) {
    assertFields(city, [
      'city', 'name', 'nameEn', 'stale', 'updatedAt', 'latest', 'series',
      'hourlyAvgPm25', 'avgPm25', 'daysOverWho24h',
    ]);
    assert.equal(typeof city.name, 'string');
    assert.equal(typeof city.nameEn, 'string');
    assert.equal(typeof city.stale, 'boolean');
    assert.ok(city.updatedAt === null || (city.updatedAt.endsWith('Z') && Number.isFinite(Date.parse(city.updatedAt))));
    assert.ok(Array.isArray(city.series) && city.series.length <= 168);
    assert.equal(city.hourlyAvgPm25.length, 24);
    assert.ok(city.hourlyAvgPm25.every(nullableMeasurement));
    assert.ok(nullableMeasurement(city.avgPm25));
    assert.ok(city.daysOverWho24h === null || (Number.isInteger(city.daysOverWho24h) && city.daysOverWho24h >= 0));

    for (const point of city.series) {
      assertFields(point, ['t', 'usAqi', 'pm2_5']);
      assert.match(point.t, /^\d{4}-\d{2}-\d{2}T\d{2}:00$/);
      assert.ok(nullableMeasurement(point.pm2_5));
      assert.ok(point.usAqi === null || (Number.isInteger(point.usAqi) && point.usAqi >= 0));
    }

    if (city.latest !== null) {
      assertFields(city.latest, ['tsLocal', 'tsUtc', 'usAqi', 'category', 'pm2_5', 'pm10']);
      assertUtcPair(city.latest.tsLocal, city.latest.tsUtc);
      assert.ok(Number.isInteger(city.latest.usAqi) && city.latest.usAqi >= 0);
      assert.ok(AQI_CATEGORIES.includes(city.latest.category));
      assert.ok(nullableMeasurement(city.latest.pm2_5));
      assert.ok(nullableMeasurement(city.latest.pm10));
    }
  }
}

test('hourly ingest writes the documented JSON Lines schema and Vietnam date partition', async () => {
  const api = makeApi({ startDate: '2026-11-25', days: 8, pm25: () => null });
  const { deps, storage } = makeDeps({ now: NOW, fetchImpl: fakeFetch(() => api) });
  await run({ mode: 'hourly' }, deps);
  const date = '2026-12-01';
  const partition = storage.objects.get(`${CONFIG.dataBucket}/raw/air_quality/city=hanoi/dt=${date}/data.jsonl`);
  assert.equal(partition.contentType, 'application/x-ndjson');
  const rows = partition.body.trimEnd().split('\n').map((line) => JSON.parse(line));
  assert.equal(rows.length, 24);
  assert.equal(new Set(rows.map(({ ts_local }) => ts_local)).size, 24);
  for (const row of rows) {
    assertFields(row, [
      'city', 'city_name', 'lat', 'lon', 'ts_local', 'ts_utc', 'local_hour',
      ...POLLUTANTS, 'us_aqi', 'source', 'ingested_at',
    ]);
    assert.equal(row.city, 'hanoi');
    assert.equal(row.city_name, 'Hanoi');
    assert.equal(row.lat, 21.0285);
    assert.equal(row.lon, 105.8542);
    assert.equal(row.ts_local.slice(0, 10), date);
    assert.equal(row.local_hour, Number(row.ts_local.slice(11, 13)));
    assertUtcPair(row.ts_local, row.ts_utc);
    assert.equal(row.source, 'open-meteo-cams');
    assert.equal(row.ingested_at, NOW);
    assert.equal(row.pm2_5, null);
    assert.ok([...POLLUTANTS, 'us_aqi'].every((field) => nullableMeasurement(row[field])));
  }
});

test('Lambda output and the web fixture satisfy dashboard v1 even with unavailable data', async () => {
  const api = makeApi({ startDate: '2026-11-25', days: 8, aqi: (i) => (i % 2 ? 60 : null) });
  const fetchImpl = fakeFetch((city) => (city.id === 'haiphong' ? new Response('down', { status: 503 }) : api));
  const { deps, storage } = makeDeps({ now: NOW, fetchImpl });
  await run({ mode: 'hourly' }, deps);

  const output = storage.objects.get(`${CONFIG.webBucket}/data/dashboard.json`);
  assert.equal(output.contentType, 'application/json; charset=utf-8');
  assert.equal(output.cacheControl, 'public, max-age=300');
  const dashboard = JSON.parse(output.body);
  const fixture = JSON.parse(readFileSync(new URL('../web/dev-fixtures/dashboard.json', import.meta.url), 'utf8'));
  assertDashboardV1(dashboard);
  assertDashboardV1(fixture);

  const unavailable = dashboard.cities.find(({ city }) => city === 'haiphong');
  assert.equal(unavailable.stale, true);
  assert.equal(unavailable.latest, null);
  assert.equal(unavailable.updatedAt, null);
  assert.deepEqual(unavailable.series, []);
  assert.ok(unavailable.hourlyAvgPm25.every((value) => value === null));
  assert.equal(unavailable.avgPm25, null);
  assert.equal(unavailable.daysOverWho24h, null);
  assert.ok(dashboard.cities[0].series.some(({ usAqi }) => usAqi === null));
});
