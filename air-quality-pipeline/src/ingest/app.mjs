import { AQI_ALARM_CITY_IDS, CITIES, CITY_CONCURRENCY, findCity } from './cities.mjs';
import { fetchAirQuality } from './client.mjs';
import { ValidationError, groupByDate, isDayComplete, rawKey, toJsonl, toRecords } from './transform.mjs';
import { SCHEMA_VERSION, buildCitySummary, dataAgeMinutes, mergeDashboard } from './summary.mjs';
import { emfLine, writeEmf } from './metrics.mjs';
import { createS3Storage } from './storage.mjs';
import { addDays, dateRange, isValidDate, toIsoSeconds, vnParts } from './time.mjs';

export const MAX_BACKFILL_DAYS = 92;
const WRITE_CONCURRENCY = 8;

export function loadConfig(env = process.env) {
  const { DATA_BUCKET, WEB_BUCKET } = env;
  if (!DATA_BUCKET || !WEB_BUCKET) throw new Error('DATA_BUCKET and WEB_BUCKET must be set');
  return {
    dataBucket: DATA_BUCKET,
    webBucket: WEB_BUCKET,
    dashboardKey: env.DASHBOARD_KEY || 'data/dashboard.json',
    apiBaseUrl: env.API_BASE_URL || undefined,
  };
}

const defaultLog = (entry) => console.log(JSON.stringify(entry));

let storagePromise;

/** Lambda entry point. */
export async function handler(event = {}, context = {}) {
  storagePromise ??= createS3Storage();
  return run(event, {
    config: loadConfig(),
    storage: await storagePromise,
    now: () => new Date(),
    fetchImpl: globalThis.fetch,
    log: defaultLog,
    emit: writeEmf,
    requestId: context.awsRequestId,
  });
}

/** Testable core: all side effects come from `deps`. */
export async function run(event, deps) {
  const mode = event?.mode ?? 'hourly';
  if (mode === 'hourly') return runHourly(event, deps);
  if (mode === 'backfill') return runBackfill(event, deps);
  throw new ValidationError(`unknown mode: ${mode}`);
}

async function mapLimit(items, limit, fn) {
  const results = [];
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  });
  await Promise.all(workers);
  return results;
}

function errorInfo(err) {
  return { errorType: err?.name ?? 'Error', errorMessage: err?.message ?? String(err) };
}

async function settleCities(cities, operation) {
  const results = [];
  for (let index = 0; index < cities.length; index += CITY_CONCURRENCY) {
    const batch = cities.slice(index, index + CITY_CONCURRENCY);
    results.push(...await Promise.allSettled(batch.map(operation)));
  }
  return results;
}

// ---------------------------------------------------------------- hourly

async function runHourly(event, deps) {
  const { config, storage, log, emit } = deps;
  const now = deps.now();
  const vn = vnParts(now);
  const ingestedAt = toIsoSeconds(now);
  const daysToWrite = [addDays(vn.date, -1), vn.date];

  const ingestCity = async (city) => {
    const started = Date.now();
    const api = await fetchAirQuality(
      city,
      { pastDays: 7, forecastDays: 1 },
      { baseUrl: config.apiBaseUrl, fetchImpl: deps.fetchImpl, sleep: deps.sleep },
    );
    const records = toRecords(api, city, { notAfterLocal: vn.isoHour, ingestedAt });
    if (records.length === 0) throw new ValidationError('response contained no usable hours');

    const byDate = groupByDate(records);
    const written = [];
    const skipped = [];
    for (const date of daysToWrite) {
      const dayRecords = byDate.get(date) ?? [];
      if (!isDayComplete(dayRecords, date, vn)) {
        skipped.push({ date, hours: dayRecords.length });
        continue;
      }
      await storage.put({
        bucket: config.dataBucket,
        key: rawKey(city.id, date),
        body: toJsonl(dayRecords),
        contentType: 'application/x-ndjson',
      });
      written.push(date);
    }
    return { city, records, written, skipped, durationMs: Date.now() - started };
  };

  const settled = await settleCities(CITIES, ingestCity);

  const summaries = new Map();
  const failed = [];
  let filesWritten = 0;
  settled.forEach((result, i) => {
    const city = CITIES[i];
    if (result.status === 'fulfilled') {
      const { records, written, skipped, durationMs } = result.value;
      summaries.set(city.id, buildCitySummary(city, records, ingestedAt));
      filesWritten += written.length;
      log({ level: 'INFO', event: 'city_ingested', mode: 'hourly', city: city.id, records: records.length, written, skipped, durationMs });
    } else {
      failed.push(city.id);
      log({ level: 'ERROR', event: 'city_failed', mode: 'hourly', city: city.id, ...errorInfo(result.reason) });
    }
  });

  let previous = null;
  try {
    const text = await storage.getText({ bucket: config.webBucket, key: config.dashboardKey });
    previous = text ? JSON.parse(text) : null;
  } catch (err) {
    // Best effort: without the previous file, failed cities simply show as having no data.
    log({ level: 'WARN', event: 'previous_dashboard_unreadable', ...errorInfo(err) });
  }

  const dashboard =
    summaries.size > 0 ? mergeDashboard({ cities: CITIES, summaries, previous, generatedAt: ingestedAt }) : null;

  // Metrics are emitted before any throw so CloudWatch still sees failures.
  for (const summary of summaries.values()) {
    if (summary.latest?.usAqi == null || !AQI_ALARM_CITY_IDS.includes(summary.city)) continue;
    emit(
      emfLine({
        metrics: { USAQI: summary.latest.usAqi },
        dimensions: { City: summary.city },
        timestamp: Date.parse(summary.latest.tsUtc),
      }),
    );
  }
  const ageSource = dashboard ?? (previous?.schemaVersion === SCHEMA_VERSION ? previous : null);
  const age = dataAgeMinutes(ageSource, now);
  emit(
    emfLine({
      metrics: { CitiesFailed: failed.length, ...(age === null ? {} : { DataAgeMinutes: age }) },
      timestamp: now.getTime(),
    }),
  );

  if (!dashboard) {
    log({ level: 'ERROR', event: 'run_failed', mode: 'hourly', reason: 'all cities failed', requestId: deps.requestId });
    throw new Error(`all ${CITIES.length} cities failed`);
  }

  await storage.put({
    bucket: config.webBucket,
    key: config.dashboardKey,
    body: JSON.stringify(dashboard),
    contentType: 'application/json; charset=utf-8',
    cacheControl: 'public, max-age=300',
  });

  const result = {
    mode: 'hourly',
    scheduledTime: event?.scheduledTime ?? null,
    citiesOk: summaries.size,
    citiesFailed: failed,
    filesWritten,
  };
  log({ level: failed.length ? 'WARN' : 'INFO', event: 'run_completed', ...result, requestId: deps.requestId });
  return result;
}

// ---------------------------------------------------------------- backfill

export function validateBackfill(event, today) {
  const { start_date: start, end_date: end } = event ?? {};
  if (!isValidDate(start) || !isValidDate(end)) throw new ValidationError('start_date and end_date must be YYYY-MM-DD');
  if (start > end) throw new ValidationError('start_date must be on or before end_date');
  // The hourly job owns yesterday and today; backfill stops before them.
  const latestAllowed = addDays(today, -2);
  if (end > latestAllowed) throw new ValidationError(`end_date must be on or before ${latestAllowed}`);
  const days = dateRange(start, end).length;
  if (days > MAX_BACKFILL_DAYS) throw new ValidationError(`range is ${days} days; maximum is ${MAX_BACKFILL_DAYS}`);

  let cities = CITIES;
  if (event.cities !== undefined) {
    if (!Array.isArray(event.cities) || event.cities.length === 0) throw new ValidationError('cities must be a non-empty array');
    cities = [...new Set(event.cities)].map((id) => {
      const city = findCity(id);
      if (!city) throw new ValidationError(`unknown city: ${id}`);
      return city;
    });
  }
  return { start, end, days, cities };
}

async function runBackfill(event, deps) {
  const { config, storage, log } = deps;
  const now = deps.now();
  const vn = vnParts(now);
  let params;
  try {
    params = validateBackfill(event, vn.date);
  } catch (err) {
    log({ level: 'ERROR', event: 'backfill_rejected', ...errorInfo(err) });
    throw err;
  }
  const { start, end, cities } = params;
  const ingestedAt = toIsoSeconds(now);
  const dates = dateRange(start, end);

  const backfillCity = async (city) => {
    const api = await fetchAirQuality(
      city,
      { startDate: start, endDate: end },
      { baseUrl: config.apiBaseUrl, fetchImpl: deps.fetchImpl, sleep: deps.sleep },
    );
    const records = toRecords(api, city, { notAfterLocal: `${end}T23:00`, ingestedAt });
    const byDate = groupByDate(records);
    const incomplete = dates.filter((date) => byDate.get(date)?.length !== 24);
    if (incomplete.length) {
      throw new ValidationError(`expected 24 hours for ${incomplete.join(', ')}`);
    }
    await mapLimit(dates, WRITE_CONCURRENCY, (date) =>
      storage.put({
        bucket: config.dataBucket,
        key: rawKey(city.id, date),
        body: toJsonl(byDate.get(date)),
        contentType: 'application/x-ndjson',
      }),
    );
    return { files: dates.length, missingDays: 0, incomplete };
  };

  const settled = await settleCities(cities, backfillCity);
  const failed = [];
  let filesWritten = 0;
  settled.forEach((result, i) => {
    const city = cities[i];
    if (result.status === 'fulfilled') {
      filesWritten += result.value.files;
      log({ level: 'INFO', event: 'backfill_city', city: city.id, start, end, ...result.value });
    } else {
      failed.push(city.id);
      log({ level: 'ERROR', event: 'backfill_city_failed', city: city.id, start, end, ...errorInfo(result.reason) });
    }
  });

  const result = { mode: 'backfill', start, end, cities: cities.map((c) => c.id), filesWritten, citiesFailed: failed };
  log({ level: failed.length ? 'ERROR' : 'INFO', event: 'backfill_completed', ...result, requestId: deps.requestId });
  if (failed.length) throw new Error(`backfill failed for: ${failed.join(', ')}`);
  return result;
}
