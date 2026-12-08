import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import { run, validateBackfill } from '../src/ingest/app.mjs';
import { AQI_ALARM_CITY_IDS, CITIES, CITY_CONCURRENCY } from '../src/ingest/cities.mjs';
import { ValidationError } from '../src/ingest/transform.mjs';
import { CONFIG, fakeFetch, fakeStorage, makeApi, makeDeps } from './helpers.mjs';

// 03:05 UTC = 10:05 in Vietnam on 2026-12-02.
const NOW = '2026-12-02T03:05:00Z';
const rawKeyOf = (city, date) => `${CONFIG.dataBucket}/raw/air_quality/city=${city}/dt=${date}/data.jsonl`;
const dashboardKey = `${CONFIG.webBucket}/${CONFIG.dashboardKey}`;
const lines = (obj) => obj.body.trim().split('\n');

// The hourly request returns 7 past days + today (forecast hours included).
const healthyApi = () => makeApi({ startDate: '2026-11-25', days: 8, aqi: () => 160 });

test('hourly run writes yesterday + today for every city and the dashboard', async () => {
  let inFlight = 0;
  let peak = 0;
  const mock = fakeFetch(healthyApi);
  const fetchImpl = async (...args) => {
    inFlight++;
    peak = Math.max(peak, inFlight);
    await setImmediate();
    inFlight--;
    return mock(...args);
  };
  const { deps, storage, emf } = makeDeps({ now: NOW, fetchImpl });
  const result = await run({ mode: 'hourly' }, deps);

  assert.equal(result.citiesOk, CITIES.length);
  assert.equal(peak, CITY_CONCURRENCY);
  assert.deepEqual(result.citiesFailed, []);
  assert.equal(result.filesWritten, 2 * CITIES.length);
  for (const c of CITIES) {
    assert.equal(lines(storage.objects.get(rawKeyOf(c.id, '2026-12-01'))).length, 24);
    assert.equal(lines(storage.objects.get(rawKeyOf(c.id, '2026-12-02'))).length, 11); // 00:00..10:00
  }

  const dash = storage.objects.get(dashboardKey);
  assert.equal(dash.cacheControl, 'public, max-age=300');
  const parsed = JSON.parse(dash.body);
  assert.deepEqual(parsed.cities.map(({ city }) => city), CITIES.map(({ id }) => id));
  assert.equal(parsed.cities[1].latest.tsLocal, '2026-12-02T10:00');
  assert.equal(parsed.cities[1].latest.category, 'unhealthy');

  const aqiMetrics = emf.filter((m) => 'USAQI' in m);
  assert.deepEqual(aqiMetrics.map(({ City }) => City), AQI_ALARM_CITY_IDS);
  assert.equal(aqiMetrics[0]._aws.Timestamp, Date.parse('2026-12-02T03:00:00Z')); // data hour, not run time
  const pipeline = emf.find((m) => 'CitiesFailed' in m);
  assert.equal(pipeline.CitiesFailed, 0);
  assert.equal(pipeline.DataAgeMinutes, 5);
});

test('running the same hour twice gives identical objects (idempotent)', async () => {
  const storage = fakeStorage();
  const first = makeDeps({ now: NOW, fetchImpl: fakeFetch(healthyApi), storage });
  await run({ mode: 'hourly' }, first.deps);
  const snapshot = new Map([...storage.objects].map(([k, v]) => [k, v.body]));

  await run({ mode: 'hourly' }, makeDeps({ now: NOW, fetchImpl: fakeFetch(healthyApi), storage }).deps);
  assert.equal(storage.objects.size, snapshot.size);
  for (const [k, body] of snapshot) assert.equal(storage.objects.get(k).body, body, k);
});

test('one failing city does not block the others and keeps its previous data as stale', async () => {
  const storage = fakeStorage();
  await run({ mode: 'hourly' }, makeDeps({ now: NOW, fetchImpl: fakeFetch(healthyApi), storage }).deps);
  const oldHanoiRaw = storage.objects.get(rawKeyOf('hanoi', '2026-12-02')).body;

  const fetchImpl = fakeFetch((city) => (city.id === 'hanoi' ? new Response('down', { status: 503 }) : healthyApi()));
  const later = makeDeps({ now: '2026-12-02T04:05:00Z', fetchImpl, storage });
  const result = await run({ mode: 'hourly' }, later.deps);

  assert.deepEqual(result.citiesFailed, ['hanoi']);
  assert.equal(result.citiesOk, CITIES.length - 1);
  assert.equal(storage.objects.get(rawKeyOf('hanoi', '2026-12-02')).body, oldHanoiRaw);
  assert.equal(lines(storage.objects.get(rawKeyOf('hcm', '2026-12-02'))).length, 12);

  const dash = JSON.parse(storage.objects.get(dashboardKey).body);
  const hanoi = dash.cities.find((c) => c.city === 'hanoi');
  assert.equal(hanoi.stale, true);
  assert.equal(hanoi.latest.tsLocal, '2026-12-02T10:00');
  assert.equal(later.emf.find((m) => 'CitiesFailed' in m).CitiesFailed, 1);
  assert.equal(later.emf.find((m) => 'CitiesFailed' in m).DataAgeMinutes, 65);
  assert.ok(later.logs.some((l) => l.event === 'city_failed' && l.city === 'hanoi'));
});

test('invalid data for one city never overwrites its stored file', async () => {
  const storage = fakeStorage();
  await run({ mode: 'hourly' }, makeDeps({ now: NOW, fetchImpl: fakeFetch(healthyApi), storage }).deps);
  const before = storage.objects.get(rawKeyOf('danang', '2026-12-01')).body;

  const bad = () => makeApi({ startDate: '2026-11-25', days: 8, pm25: () => -5 });
  const fetchImpl = fakeFetch((city) => (city.id === 'danang' ? bad() : healthyApi()));
  const result = await run({ mode: 'hourly' }, makeDeps({ now: NOW, fetchImpl, storage }).deps);

  assert.deepEqual(result.citiesFailed, ['danang']);
  assert.equal(storage.objects.get(rawKeyOf('danang', '2026-12-01')).body, before);
});

test('when every location fails the run reports the entire catalog and keeps the old dashboard', async () => {
  const storage = fakeStorage();
  await run({ mode: 'hourly' }, makeDeps({ now: NOW, fetchImpl: fakeFetch(healthyApi), storage }).deps);
  const oldDash = storage.objects.get(dashboardKey).body;

  const down = makeDeps({
    now: '2026-12-02T06:05:00Z',
    fetchImpl: fakeFetch(() => new Response('down', { status: 500 })),
    storage,
  });
  await assert.rejects(run({ mode: 'hourly' }, down.deps), /all 34 cities failed/);
  assert.equal(storage.objects.get(dashboardKey).body, oldDash);
  const pipeline = down.emf.find((m) => 'CitiesFailed' in m);
  assert.equal(pipeline.CitiesFailed, CITIES.length);
  assert.equal(pipeline.DataAgeMinutes, 185); // heartbeat keeps growing while the source is down
});

test('a raw PUT failure counts the city once and preserves its previous partition and dashboard entry', async () => {
  const key = rawKeyOf('hanoi', '2026-12-02');
  let fail = false;
  const storage = fakeStorage({ failPutFor: (bucket, path) => fail && `${bucket}/${path}` === key });
  const fetchImpl = fakeFetch(healthyApi);
  await run({}, makeDeps({ now: NOW, fetchImpl, storage }).deps);
  const old = storage.objects.get(key);
  fail = true;

  const { deps, emf } = makeDeps({ now: '2026-12-02T04:05:00Z', fetchImpl, storage });
  const result = await run({}, deps);
  const dashboard = JSON.parse(storage.objects.get(dashboardKey).body);
  const hanoi = dashboard.cities.find((city) => city.city === 'hanoi');
  assert.deepEqual(result.citiesFailed, ['hanoi']);
  assert.equal(result.citiesOk, CITIES.length - 1);
  assert.equal(result.filesWritten, 2 * CITIES.length - 1);
  assert.equal(storage.objects.get(key), old);
  assert.equal(hanoi.stale, true);
  assert.equal(hanoi.latest.tsLocal, '2026-12-02T10:00');
  assert.equal(lines(storage.objects.get(rawKeyOf('hcm', '2026-12-02'))).length, 12);
  assert.equal(emf.find((m) => 'CitiesFailed' in m).CitiesFailed, 1);
});

test('an invalid stored dashboard does not block fresh cities or publish malformed output', async () => {
  const storage = fakeStorage();
  storage.objects.set(dashboardKey, { body: JSON.stringify({ schemaVersion: 1, cities: {} }) });
  const fetchImpl = fakeFetch((city) => (city.id === 'hanoi' ? new Response(null, { status: 503 }) : healthyApi()));
  const { deps, logs } = makeDeps({ now: NOW, fetchImpl, storage });

  await run({}, deps);
  const dashboard = JSON.parse(storage.objects.get(dashboardKey).body);
  assert.equal(dashboard.schemaVersion, 1);
  assert.deepEqual(dashboard.cities.map((city) => city.city), CITIES.map((city) => city.id));
  const hanoi = dashboard.cities.find((city) => city.city === 'hanoi');
  assert.equal(hanoi.stale, true);
  assert.equal(hanoi.latest, null);
  assert.equal(hanoi.hourlyAvgPm25.length, 24);
  assert.ok(logs.some((entry) => entry.event === 'previous_dashboard_unreadable'));
});

test('a dashboard PUT failure reports the previous published data age and leaves the old JSON intact', async () => {
  let fail = false;
  const storage = fakeStorage({ failPutFor: (bucket) => fail && bucket === CONFIG.webBucket });
  const fetchImpl = fakeFetch(healthyApi);
  await run({}, makeDeps({ now: NOW, fetchImpl, storage }).deps);
  const previous = storage.objects.get(dashboardKey);
  fail = true;

  const { deps, emf, logs } = makeDeps({ now: '2026-12-02T04:05:00Z', fetchImpl, storage });
  await assert.rejects(run({}, deps), /put failed.*dashboard.json/);
  assert.equal(storage.objects.get(dashboardKey), previous);
  assert.equal(lines(storage.objects.get(rawKeyOf('hcm', '2026-12-02'))).length, 12);
  const metrics = emf.find((entry) => 'CitiesFailed' in entry);
  assert.equal(metrics.CitiesFailed, 0);
  assert.equal(metrics.DataAgeMinutes, 65);
  assert.ok(logs.some((entry) => entry.event === 'run_failed' && entry.reason === 'dashboard_write_failed'));
  assert.ok(logs.every((entry) => entry.event !== 'run_completed'));
});

test('an incomplete "today" is not written but yesterday still is', async () => {
  // Source lags: data stops at 06:00 while it is already 10:05.
  const lagging = () => {
    const api = healthyApi();
    api.hourly.time.forEach((t, i) => {
      if (t > '2026-12-02T06:00') for (const k of Object.keys(api.hourly)) if (k !== 'time') api.hourly[k][i] = null;
    });
    return api;
  };
  const { deps, storage, logs } = makeDeps({ now: NOW, fetchImpl: fakeFetch(lagging) });
  await run({ mode: 'hourly' }, deps);
  assert.ok(storage.objects.has(rawKeyOf('hcm', '2026-12-01')));
  assert.ok(!storage.objects.has(rawKeyOf('hcm', '2026-12-02')));
  const log = logs.find((l) => l.event === 'city_ingested' && l.city === 'hcm');
  assert.deepEqual(log.skipped, [{ date: '2026-12-02', hours: 7 }]);
});

test('unknown mode is rejected', async () => {
  const { deps } = makeDeps({ now: NOW, fetchImpl: fakeFetch(healthyApi) });
  await assert.rejects(run({ mode: 'nope' }, deps), ValidationError);
});

test('backfill validation', () => {
  const today = '2026-12-02';
  assert.throws(() => validateBackfill({ start_date: '2026-11-05', end_date: '2026-11-01' }, today), /on or before end_date/);
  assert.throws(() => validateBackfill({ start_date: '2026-11-01', end_date: '2026-12-01' }, today), /2026-11-30/);
  assert.throws(() => validateBackfill({ start_date: '2026-01-01', end_date: '2026-11-30' }, today), /maximum is 92/);
  assert.throws(() => validateBackfill({ start_date: '2026-13-01', end_date: '2026-11-30' }, today), /YYYY-MM-DD/);
  assert.throws(() => validateBackfill({ start_date: '2026-11-01', end_date: '2026-11-02', cities: ['paris'] }, today), /unknown city/);
  const ok = validateBackfill({ start_date: '2026-11-01', end_date: '2026-11-30', cities: ['hanoi'] }, today);
  assert.equal(ok.days, 30);
  assert.deepEqual(ok.cities.map((c) => c.id), ['hanoi']);
});

test('backfill writes one file per city per day', async () => {
  const fetchImpl = fakeFetch((city, url) =>
    makeApi({ startDate: url.searchParams.get('start_date'), days: 10 }),
  );
  const { deps, storage } = makeDeps({ now: NOW, fetchImpl });
  const result = await run({ mode: 'backfill', start_date: '2026-11-01', end_date: '2026-11-10', cities: ['hcm', 'hanoi'] }, deps);

  assert.equal(result.filesWritten, 20);
  assert.equal(lines(storage.objects.get(rawKeyOf('hanoi', '2026-11-10'))).length, 24);
  assert.ok(!storage.objects.has(dashboardKey));
  assert.ok(fetchImpl.calls.every((u) => u.includes('start_date=2026-11-01') && u.includes('end_date=2026-11-10')));
});

test('backfill reports failure when a city cannot be fetched', async () => {
  const fetchImpl = fakeFetch((city, url) =>
    city.id === 'hcm' ? new Response('bad', { status: 400 }) : makeApi({ startDate: url.searchParams.get('start_date'), days: 2 }),
  );
  const { deps, storage } = makeDeps({ now: NOW, fetchImpl });
  await assert.rejects(run({ mode: 'backfill', start_date: '2026-11-01', end_date: '2026-11-02' }, deps), /hcm/);
  assert.ok(storage.objects.has(rawKeyOf('hanoi', '2026-11-02')));
});

test('backfill leaves existing partitions intact if any requested day is missing or incomplete', async () => {
  const fetchImpl = fakeFetch((city) => {
    const api = makeApi({ startDate: '2026-11-01', days: city.id === 'hcm' ? 2 : 3 });
    api.hourly.ozone[24] = null;
    if (city.id === 'hcm') {
      for (const field of Object.keys(api.hourly)) {
        if (field !== 'time') api.hourly[field][24] = null;
      }
    }
    return api;
  });
  const { deps, storage, logs } = makeDeps({ now: NOW, fetchImpl });
  const key = rawKeyOf('hcm', '2026-11-02');
  const previous = { body: 'existing complete partition' };
  storage.objects.set(key, previous);

  await assert.rejects(
    run({ mode: 'backfill', start_date: '2026-11-01', end_date: '2026-11-03', cities: ['hcm', 'hanoi'] }, deps),
    /backfill failed for: hcm/,
  );

  assert.equal(storage.objects.get(key), previous);
  assert.ok(!storage.objects.has(rawKeyOf('hcm', '2026-11-01')));
  assert.match(JSON.stringify(logs.find((log) => log.event === 'backfill_city_failed')), /2026-11-02, 2026-11-03/);
  const hanoi = lines(storage.objects.get(rawKeyOf('hanoi', '2026-11-02')));
  assert.equal(hanoi.length, 24);
  assert.equal(JSON.parse(hanoi[0]).ozone, null);
});

test('backfill drains active PUTs on failure, stops queued writes and safely reuses keys on retry', async () => {
  const storage = fakeStorage();
  const key = rawKeyOf('hcm', '2026-11-01');
  const previous = { body: 'previous partition' };
  storage.objects.set(key, previous);
  const released = Promise.withResolvers();
  const put = storage.put;
  const started = [];
  storage.put = async (object) => {
    started.push(object.key);
    if (`${object.bucket}/${object.key}` === key) throw new Error('first PUT failed');
    await released.promise;
    await put(object);
  };
  const fetchImpl = fakeFetch(() => makeApi({ startDate: '2026-11-01', days: 10 }));
  const { deps, logs } = makeDeps({ now: NOW, fetchImpl, storage });
  const event = { mode: 'backfill', start_date: '2026-11-01', end_date: '2026-11-10', cities: ['hcm'] };

  const pending = assert.rejects(run(event, deps), /backfill failed for: hcm/);
  try {
    await setImmediate();
    assert.equal(started.length, 8);
    assert.ok(logs.every((entry) => entry.event !== 'backfill_completed'));
  } finally {
    released.resolve();
    await pending;
  }
  assert.equal(started.length, 8);
  assert.equal(storage.objects.get(key), previous);
  assert.equal(logs.find((entry) => entry.event === 'backfill_completed').filesWritten, 7);

  storage.put = put;
  const result = await run(event, deps);
  assert.equal(result.filesWritten, 10);
  assert.equal(storage.objects.size, 10);
  for (const object of storage.objects.values()) assert.equal(lines(object).length, 24);
});
