import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CITIES } from '../src/ingest/cities.mjs';
import { toRecords } from '../src/ingest/transform.mjs';
import { aqiCategory, buildCitySummary, dataAgeMinutes, mergeDashboard } from '../src/ingest/summary.mjs';
import { emfLine } from '../src/ingest/metrics.mjs';
import { makeApi } from './helpers.mjs';

const city = CITIES[1];

test('aqiCategory follows US EPA boundaries', () => {
  const cases = [
    [0, 'good'], [50, 'good'], [51, 'moderate'], [100, 'moderate'], [101, 'usg'], [150, 'usg'],
    [151, 'unhealthy'], [200, 'unhealthy'], [201, 'very_unhealthy'], [300, 'very_unhealthy'],
    [301, 'hazardous'], [null, null],
  ];
  for (const [aqi, expected] of cases) assert.equal(aqiCategory(aqi), expected, `AQI ${aqi}`);
});

test('summary keeps a 7-day window and counts WHO days by 24h mean', () => {
  // 8 days of data; day index 0..7. Days 2 and 5 average 30 µg/m³, others 10 µg/m³.
  const api = makeApi({
    startDate: '2026-11-24',
    days: 8,
    pm25: (i) => ([2, 5].includes(Math.floor(i / 24)) ? 30 : 10),
    aqi: (i) => i,
  });
  const records = toRecords(api, city, { notAfterLocal: '2026-12-01T23:00', ingestedAt: 'x' });
  const s = buildCitySummary(city, records, '2026-12-01T17:05:00Z');

  assert.equal(s.series.length, 168);
  assert.equal(s.series[0].t, '2026-11-25T00:00');
  assert.equal(s.latest.tsLocal, '2026-12-01T23:00');
  assert.equal(s.latest.usAqi, 191);
  assert.equal(s.latest.category, 'unhealthy');
  assert.equal(s.daysOverWho24h, 2);
  assert.equal(s.hourlyAvgPm25.length, 24);
  assert.equal(s.avgPm25, 15.7); // (2*30 + 5*10) / 7
});

test('a day with too few hours is not counted for WHO', () => {
  const api = makeApi({ startDate: '2026-12-01', days: 1, pm25: () => 50 });
  const records = toRecords(api, city, { notAfterLocal: '2026-12-01T10:00', ingestedAt: 'x' });
  assert.equal(buildCitySummary(city, records, 'x').daysOverWho24h, 0);
});

test('mergeDashboard keeps previous data for failed cities and marks it stale', () => {
  const fresh = new Map([['hcm', { city: 'hcm', stale: false, latest: { usAqi: 80 } }]]);
  const previous = { schemaVersion: 1, cities: [{ city: 'hanoi', stale: false, latest: { usAqi: 170 } }] };
  const d = mergeDashboard({ cities: CITIES, summaries: fresh, previous, generatedAt: 'now' });

  assert.equal(d.cities.length, CITIES.length);
  assert.deepEqual(d.cities.map((c) => c.city), CITIES.map((c) => c.id));
  assert.equal(d.cities[0].stale, false);
  assert.deepEqual(d.cities[1], { city: 'hanoi', stale: true, latest: { usAqi: 170 } });
  assert.equal(d.cities[2].stale, true);
  assert.equal(d.cities[2].latest, null);
});

test('mergeDashboard ignores a previous file with another schema version', () => {
  const previous = { schemaVersion: 99, cities: [{ city: 'hanoi', latest: { usAqi: 1 } }] };
  const d = mergeDashboard({ cities: CITIES, summaries: new Map(), previous, generatedAt: 'now' });
  assert.equal(d.cities[1].latest, null);
});

test('dataAgeMinutes reports the oldest valid city timestamp', () => {
  const d = { cities: [
    { latest: { tsUtc: '2026-12-02T01:00:00Z' } },
    { latest: { tsUtc: '2026-12-01T22:00:00Z' } },
    { latest: { tsUtc: 'invalid' } },
    { latest: null },
  ] };
  assert.equal(dataAgeMinutes(d, new Date('2026-12-02T01:05:00Z')), 185);
  assert.equal(dataAgeMinutes({ cities: [] }, new Date()), null);
});

test('emfLine produces a valid Embedded Metric Format document', () => {
  const line = JSON.parse(emfLine({ metrics: { USAQI: 160 }, dimensions: { City: 'hanoi' }, timestamp: 1000 }));
  assert.deepEqual(line._aws.CloudWatchMetrics[0], {
    Namespace: 'AQIPipeline',
    Dimensions: [['City']],
    Metrics: [{ Name: 'USAQI', Unit: 'None' }],
  });
  assert.equal(line._aws.Timestamp, 1000);
  assert.equal(line.City, 'hanoi');
  assert.equal(line.USAQI, 160);

  const noDims = JSON.parse(emfLine({ metrics: { CitiesFailed: 0 } }));
  assert.deepEqual(noDims._aws.CloudWatchMetrics[0].Dimensions, [[]]);
});
