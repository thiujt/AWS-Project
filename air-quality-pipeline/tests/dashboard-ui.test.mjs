import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CITIES } from '../src/ingest/cities.mjs';
import {
  aqiCategory, buildHistory, CITY_LOCATIONS, filterLocations, HOUR_MS, limitHistoryHours, localHourLabel,
  normalizeDashboard, parseLocalHour, rankLocations, summarizeOverview,
} from '../web/assets/dashboard-data.js';

const fixture = JSON.parse(readFileSync(new URL('../web/dev-fixtures/dashboard.json', import.meta.url), 'utf8'));

test('dashboard locations follow ingestion configuration and EPA boundaries', () => {
  assert.deepEqual(CITY_LOCATIONS, CITIES.map(({ id, ...city }) => ({ city: id, ...city })));
  const template = readFileSync(new URL('../template.yaml', import.meta.url), 'utf8');
  assert.deepEqual(/projection\.city\.values: ([\w,]+)/.exec(template)[1].split(','), CITIES.map(({ id }) => id));
  assert.equal(new Set(CITIES.map(({ id }) => id)).size, 34);
  assert.deepEqual(CITIES.map(({ code }) => code).sort(), '01 04 08 11 12 14 15 19 20 22 24 25 31 33 37 38 40 42 44 46 48 51 52 56 66 68 75 79 80 82 86 91 92 96'.split(' '));
  const cases = [
    [null, 'unknown'], [-1, 'unknown'], [0, 'good'], [50, 'good'], [51, 'moderate'],
    [100, 'moderate'], [101, 'usg'], [150, 'usg'], [151, 'unhealthy'], [200, 'unhealthy'],
    [201, 'very_unhealthy'], [300, 'very_unhealthy'], [301, 'hazardous'],
  ];
  for (const [value, category] of cases) assert.equal(aqiCategory(value), category, String(value));
});

test('full dashboard fixture uses provider values and ranks 34 available locations', () => {
  const normalized = normalizeDashboard(fixture);
  const overview = summarizeOverview(normalized.cities);
  assert.equal(overview.available, 34);
  assert.equal(overview.partial, false);
  assert.equal(overview.empty, false);
  assert.equal(overview.highest.latest.usAqi, Math.max(...fixture.cities.map((city) => city.latest.usAqi)));
  assert.equal(overview.lowest.latest.usAqi, Math.min(...fixture.cities.map((city) => city.latest.usAqi)));
  assert.ok(normalized.cities.every((city) => city.series.length <= 168));
});

test('directory matches accented, plain and English point names, and older snapshots still load', () => {
  assert.deepEqual(filterLocations(CITY_LOCATIONS, 'DAK lak').map(({ city }) => city), ['dak_lak']);
  assert.deepEqual(filterLocations(CITY_LOCATIONS, 'hạ long').map(({ city }) => city), ['quang_ninh']);
  assert.deepEqual(filterLocations(CITY_LOCATIONS, 'viet tri').map(({ city }) => city), ['phu_tho']);
  assert.deepEqual(filterLocations(CITY_LOCATIONS, 'missing place'), []);
  const { cities } = normalizeDashboard({ ...fixture, cities: fixture.cities.slice(0, 5) });
  assert.equal(summarizeOverview(cities).available, 5);
  assert.equal(cities.find(({ city }) => city === 'hue').latest, null);
});

test('missing cities and null metrics keep stable identities, stale values stay out of the AQI ranking', () => {
  const raw = structuredClone(fixture);
  raw.cities = raw.cities.slice(0, 3);
  raw.cities[0].stale = true;
  raw.cities[1].latest.pm10 = null;
  raw.cities[2].latest.usAqi = null;
  const { cities } = normalizeDashboard(raw);
  const summary = summarizeOverview(cities);
  assert.equal(summary.available, 1);
  assert.equal(summary.highest.city, raw.cities[1].city);
  assert.equal(summary.partial, true);
  assert.equal(cities[0].latest.usAqi, raw.cities[0].latest.usAqi);
  assert.equal(cities[1].latest.pm10, null);
  assert.equal(cities[2].latest.usAqi, null);
  assert.equal(cities[3].city, 'cantho');
  assert.equal(cities[3].latest, null);
  assert.ok(cities[3].hourlyAvgPm25.every((value) => value === null));
});

test('a valid empty response is distinct from an invalid v1 payload', () => {
  assert.equal(normalizeDashboard({ schemaVersion: 2, cities: [] }), null);
  assert.equal(normalizeDashboard({ schemaVersion: 1, cities: {} }), null);
  assert.equal(normalizeDashboard({ schemaVersion: 1, cities: [{ city: 'unknown' }] }), null);
  const empty = normalizeDashboard({ schemaVersion: 1, cities: [] });
  const summary = summarizeOverview(empty.cities);
  assert.equal(summary.empty, true);
  assert.equal(summary.highest, null);
});

test('history retains elapsed hours, inserting a break for missing hours and preserving explicit null', () => {
  const start = parseLocalHour('2026-12-03T08:00');
  assert.equal(new Date(start).toISOString(), '2026-12-03T01:00:00.000Z');
  assert.equal(parseLocalHour('2026-11-31T08:00'), null);
  assert.equal(parseLocalHour('2026-12-03T08:05'), null);
  const { cities } = normalizeDashboard({ schemaVersion: 1, cities: [{ city: 'hcm', series: [
    { t: localHourLabel(start), usAqi: 42 },
    { t: localHourLabel(start + 3 * HOUR_MS), usAqi: null },
    { t: localHourLabel(start + 4 * HOUR_MS), usAqi: 51 },
  ] }] });
  const { times, traces } = buildHistory(cities.slice(0, 1));
  assert.deepEqual(times, [start, start + HOUR_MS, start + 3 * HOUR_MS, start + 4 * HOUR_MS]);
  assert.deepEqual(traces[0].points.map(({ y }) => y), [42, null, null, 51]);
  assert.equal(traces[0].values.has(start + HOUR_MS), false);
  assert.equal(traces[0].values.get(start + 3 * HOUR_MS), null);
});

test('ranking keeps stale or unavailable metrics visible without assigning a rank', () => {
  const [hcm, hanoi, danang, cantho] = normalizeDashboard(fixture).cities;
  const cities = [
    { ...hcm, latest: { usAqi: 99 }, avgPm25: 10 },
    { ...hanoi, latest: { usAqi: 62 }, avgPm25: 22 },
    { ...danang, stale: true, latest: { usAqi: 200 }, avgPm25: 40 },
    { ...cantho, latest: null, avgPm25: null },
  ];
  const rank = (mode) => rankLocations(cities, mode, 'en').map(({ city, rank }) => [city.city, rank]);
  assert.deepEqual(rank('aqi'), [['hcm', 1], ['hanoi', 2], ['cantho', null], ['danang', null]]);
  assert.deepEqual(rank('pm25'), [['hanoi', 1], ['hcm', 2], ['cantho', null], ['danang', null]]);
  assert.deepEqual(rank('name'), [['cantho', null], ['danang', null], ['hanoi', null], ['hcm', null]]);
});

test('history window shares a cutoff across cities and preserves missing and null readings', () => {
  const latest = parseLocalHour('2026-12-07T12:00');
  const point = (hoursAgo, usAqi) => ({ time: latest - hoursAgo * HOUR_MS, usAqi });
  const cities = [
    { city: 'hcm', series: [point(24, 70), point(23, 60), point(1, null), point(0, 52)] },
    { city: 'hanoi', series: [point(48, 90), point(24, 91)] },
  ];
  const day = limitHistoryHours(cities, 24);
  assert.deepEqual(day.map(({ series }) => series.length), [3, 0]);
  const [primary] = buildHistory(day).traces;
  assert.equal(primary.values.has(latest - 22 * HOUR_MS), false);
  assert.equal(primary.values.get(latest - HOUR_MS), null);
  assert.deepEqual(limitHistoryHours(cities, 72).map(({ series }) => series.length), [4, 2]);
  assert.equal(limitHistoryHours(cities, null), cities);
});
