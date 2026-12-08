import { LOCATIONS } from './locations.js';

export const CITY_LOCATIONS = Object.freeze(LOCATIONS.map(({ id, ...location }) => ({ city: id, ...location })));

function searchable(value) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replaceAll('đ', 'd');
}

export function filterLocations(locations, query) {
  const words = searchable(query).trim().split(/\s+/);
  return locations.filter((location) => {
    const text = searchable([location.name, location.nameEn, location.point, location.pointEn].filter(Boolean).join(' '));
    return words.every((word) => text.includes(word));
  });
}

export function rankLocations(cities, order, language) {
  const collator = new Intl.Collator(language);
  const name = (city) => language === 'en' ? city.nameEn : city.name;
  const value = (city) => {
    if (city.stale || order === 'name') return null;
    return order === 'pm25' ? city.avgPm25 : (city.latest?.usAqi ?? null);
  };
  const entries = cities.map((city) => ({ city, value: value(city) }));
  entries.sort((a, b) => (b.value ?? -1) - (a.value ?? -1) || collator.compare(name(a.city), name(b.city)));
  return entries.map(({ city, value }, index) => ({ city, rank: value === null ? null : index + 1 }));
}

export const HOUR_MS = 3600000;
const VN_OFFSET = 7 * HOUR_MS;
const reading = (value) => (Number.isFinite(value) && value >= 0 ? value : null);
const aqiReading = (value) => (Number.isInteger(value) && value >= 0 ? value : null);
const safeLabel = (value, fallback) => (typeof value === 'string' && value.trim() ? value.trim() : fallback);

export function aqiCategory(value) {
  if (aqiReading(value) === null) return 'unknown';
  if (value <= 50) return 'good';
  if (value <= 100) return 'moderate';
  if (value <= 150) return 'usg';
  if (value <= 200) return 'unhealthy';
  if (value <= 300) return 'very_unhealthy';
  return 'hazardous';
}

export function localHourLabel(time) {
  return new Date(time + VN_OFFSET).toISOString().slice(0, 16);
}

export function parseLocalHour(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):00$/.test(value)) return null;
  const time = Date.parse(value + '+07:00');
  return Number.isFinite(time) && localHourLabel(time) === value ? time : null;
}

function normalizeCity(location, raw) {
  const series = new Map();
  for (const point of Array.isArray(raw?.series) ? raw.series : []) {
    const time = parseLocalHour(point?.t);
    if (time !== null && !series.has(time)) {
      series.set(time, { t: point.t, time, usAqi: aqiReading(point.usAqi), pm2_5: reading(point.pm2_5) });
    }
  }
  const sourceLatest = raw?.latest;
  const latestTime = parseLocalHour(sourceLatest?.tsLocal);
  const latest = latestTime === null ? null : {
    tsLocal: sourceLatest.tsLocal,
    usAqi: aqiReading(sourceLatest.usAqi),
    pm2_5: reading(sourceLatest.pm2_5),
    pm10: reading(sourceLatest.pm10),
  };
  return {
    ...location,
    name: safeLabel(raw?.name, location.name),
    nameEn: safeLabel(raw?.nameEn, location.nameEn),
    stale: raw?.stale === true,
    latest,
    series: [...series.values()].sort((a, b) => a.time - b.time).slice(-168),
    hourlyAvgPm25: Array.from({ length: 24 }, (_, hour) => reading(raw?.hourlyAvgPm25?.[hour])),
    avgPm25: reading(raw?.avgPm25),
    daysOverWho24h: aqiReading(raw?.daysOverWho24h),
  };
}

export function normalizeDashboard(raw) {
  if (!raw || raw.schemaVersion !== 1 || !Array.isArray(raw.cities)) return null;
  const cityById = new Map(raw.cities.filter((entry) => typeof entry?.city === 'string').map((entry) => [entry.city, entry]));
  if (raw.cities.length && !CITY_LOCATIONS.some(({ city }) => cityById.has(city))) return null;
  return {
    generatedAt: typeof raw.generatedAt === 'string' ? raw.generatedAt : null,
    source: safeLabel(raw.source, null),
    cities: CITY_LOCATIONS.map((location) => normalizeCity(location, cityById.get(location.city))),
  };
}

export function summarizeOverview(cities) {
  const current = cities.filter((city) => !city.stale && city.latest?.usAqi != null);
  const ordered = current.sort((a, b) => b.latest.usAqi - a.latest.usAqi);
  const empty = !cities.some((city) => [city.latest?.usAqi, city.latest?.pm2_5, city.latest?.pm10, city.avgPm25].some(Number.isFinite)
    || city.series.some((point) => point.usAqi !== null || point.pm2_5 !== null)
    || city.hourlyAvgPm25.some(Number.isFinite));
  return {
    available: ordered.length,
    highest: ordered[0] ?? null,
    lowest: ordered.at(-1) ?? null,
    partial: ordered.length < cities.length || cities.some((city) => city.latest?.pm2_5 == null || city.latest?.pm10 == null),
    empty,
  };
}

export function buildHistory(cities) {
  const times = new Set();
  const traces = cities.map((city) => {
    const values = new Map();
    const points = [];
    let prior = null;
    for (const { time, usAqi } of city.series) {
      if (prior !== null && time - prior > HOUR_MS) {
        const gap = prior + HOUR_MS;
        points.push({ x: gap, y: null });
        times.add(gap);
      }
      values.set(time, usAqi);
      times.add(time);
      points.push({ x: time, y: usAqi });
      prior = time;
    }
    return { city, values, points };
  });
  return { traces, times: [...times].sort((a, b) => a - b) };
}

export function limitHistoryHours(cities, hours) {
  if (hours === null) return cities;
  const latest = Math.max(...cities.map((city) => city.series.at(-1)?.time ?? -Infinity));
  const earliest = latest - (hours - 1) * HOUR_MS;
  return cities.map((city) => ({ ...city, series: city.series.filter(({ time }) => time >= earliest) }));
}
