export const SCHEMA_VERSION = 1;
export const WINDOW_DAYS = 7;
export const WINDOW_HOURS = WINDOW_DAYS * 24;
/** WHO 2021 guideline: PM2.5 24-hour mean. */
export const WHO_PM25_24H = 15;
/** A day needs at least this many hourly values before its 24h mean is counted. */
export const MIN_HOURS_PER_DAY = 18;
export const SOURCE_LABEL = 'Open-Meteo Air Quality API (CAMS model data)';

/** US EPA AQI category. */
export function aqiCategory(aqi) {
  if (aqi === null || aqi === undefined || !Number.isFinite(aqi)) return null;
  const a = Math.round(aqi);
  if (a <= 50) return 'good';
  if (a <= 100) return 'moderate';
  if (a <= 150) return 'usg';
  if (a <= 200) return 'unhealthy';
  if (a <= 300) return 'very_unhealthy';
  return 'hazardous';
}

const round1 = (x) => Math.round(x * 10) / 10;
const mean = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;
const roundAqi = (x) => (x === null ? null : Math.round(x));

/** Build the public summary for one city from its hourly records (any order). */
export function buildCitySummary(city, records, updatedAt) {
  const sorted = [...records].sort((a, b) => (a.ts_local < b.ts_local ? -1 : a.ts_local > b.ts_local ? 1 : 0));
  const window = sorted.slice(-WINDOW_HOURS);

  const latestRec = [...window].reverse().find((r) => r.us_aqi !== null) ?? null;
  const latest = latestRec && {
    tsLocal: latestRec.ts_local,
    tsUtc: latestRec.ts_utc,
    usAqi: roundAqi(latestRec.us_aqi),
    category: aqiCategory(latestRec.us_aqi),
    pm2_5: latestRec.pm2_5,
    pm10: latestRec.pm10,
  };

  const byHour = Array.from({ length: 24 }, () => []);
  const byDay = new Map();
  const allPm = [];
  for (const r of window) {
    if (r.pm2_5 === null) continue;
    byHour[r.local_hour].push(r.pm2_5);
    allPm.push(r.pm2_5);
    const day = r.ts_local.slice(0, 10);
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day).push(r.pm2_5);
  }

  let daysOverWho24h = 0;
  for (const values of byDay.values()) {
    if (values.length >= MIN_HOURS_PER_DAY && mean(values) > WHO_PM25_24H) daysOverWho24h++;
  }

  return {
    city: city.id,
    name: city.name,
    nameEn: city.nameEn,
    stale: false,
    updatedAt,
    latest,
    series: window.map((r) => ({ t: r.ts_local, usAqi: roundAqi(r.us_aqi), pm2_5: r.pm2_5 })),
    hourlyAvgPm25: byHour.map((xs) => (xs.length ? round1(mean(xs)) : null)),
    avgPm25: allPm.length ? round1(mean(allPm)) : null,
    daysOverWho24h,
  };
}

function emptyCity(city) {
  return {
    city: city.id,
    name: city.name,
    nameEn: city.nameEn,
    stale: true,
    updatedAt: null,
    latest: null,
    series: [],
    hourlyAvgPm25: Array(24).fill(null),
    avgPm25: null,
    daysOverWho24h: null,
  };
}

/**
 * Combine fresh city summaries with the previous dashboard.
 * Cities that failed this run keep their previous entry, marked stale.
 */
export function mergeDashboard({ cities, summaries, previous, generatedAt }) {
  const prevCities = previous?.schemaVersion === SCHEMA_VERSION ? previous.cities ?? [] : [];
  const prevById = new Map(prevCities.map((c) => [c.city, c]));
  return {
    schemaVersion: SCHEMA_VERSION,
    generatedAt,
    source: SOURCE_LABEL,
    windowDays: WINDOW_DAYS,
    cities: cities.map((city) => {
      const fresh = summaries.get(city.id);
      if (fresh) return fresh;
      const prev = prevById.get(city.id);
      return prev ? { ...prev, stale: true } : emptyCity(city);
    }),
  };
}

/** Age in minutes of the oldest "latest" data point across cities; null when no city has data. */
export function dataAgeMinutes(dashboard, now) {
  const ages = (dashboard?.cities ?? [])
    .filter((c) => c.latest?.tsUtc)
    .map((c) => Math.round((now.getTime() - Date.parse(c.latest.tsUtc)) / 60000))
    .filter(Number.isFinite);
  return ages.length ? Math.max(...ages) : null;
}
