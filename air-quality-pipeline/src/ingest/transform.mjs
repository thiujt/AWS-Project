import { HOURLY_VARS } from './client.mjs';
import { isValidDate, localIsoToUtcIso } from './time.mjs';

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}

const TS_RE = /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):00$/;

/** Hours of "today" we allow the source to lag behind before a day file counts as complete. */
export const LAG_HOURS = 2;

/**
 * Validate an Open-Meteo response and convert it to flat hourly records.
 * Hours after `notAfterLocal` (forecast) and hours where every value is null are dropped.
 * Any malformed value rejects the whole response so bad data never overwrites good data.
 */
export function toRecords(api, city, { notAfterLocal, ingestedAt }) {
  const hourly = api?.hourly;
  if (!hourly || !Array.isArray(hourly.time)) throw new ValidationError('missing hourly.time');
  const n = hourly.time.length;
  for (const v of HOURLY_VARS) {
    if (!Array.isArray(hourly[v]) || hourly[v].length !== n) {
      throw new ValidationError(`hourly.${v} missing or length mismatch`);
    }
  }

  const records = [];
  const seen = new Set();
  for (let i = 0; i < n; i++) {
    const ts = hourly.time[i];
    if (typeof ts !== 'string' || !TS_RE.test(ts) || !isValidDate(ts.slice(0, 10))) {
      throw new ValidationError(`invalid time at index ${i}`);
    }
    if (notAfterLocal && ts > notAfterLocal) continue;
    if (seen.has(ts)) throw new ValidationError(`duplicate time ${ts}`);
    seen.add(ts);

    const values = {};
    let hasValue = false;
    for (const v of HOURLY_VARS) {
      const x = hourly[v][i];
      if (x === null || x === undefined) {
        values[v] = null;
        continue;
      }
      if (typeof x !== 'number' || !Number.isFinite(x) || x < 0) {
        throw new ValidationError(`invalid ${v} at ${ts}`);
      }
      values[v] = x;
      hasValue = true;
    }
    if (!hasValue) continue;

    records.push({
      city: city.id,
      city_name: city.nameEn,
      lat: city.lat,
      lon: city.lon,
      ts_local: ts,
      ts_utc: localIsoToUtcIso(ts),
      local_hour: Number(ts.slice(11, 13)),
      ...values,
      source: 'open-meteo-cams',
      ingested_at: ingestedAt,
    });
  }
  return records;
}

export function groupByDate(records) {
  const byDate = new Map();
  for (const r of records) {
    const date = r.ts_local.slice(0, 10);
    if (!byDate.has(date)) byDate.set(date, []);
    byDate.get(date).push(r);
  }
  return byDate;
}

/** Number of hourly records a day file must have before the hourly run overwrites it. */
export function expectedHours(date, now) {
  if (date < now.date) return 24;
  if (date === now.date) return Math.max(1, now.hour + 1 - LAG_HOURS);
  return Infinity;
}

export function isDayComplete(records, date, now) {
  return records.length > 0 && records.length >= expectedHours(date, now);
}

export function rawKey(cityId, date) {
  return `raw/air_quality/city=${cityId}/dt=${date}/data.jsonl`;
}

export function toJsonl(records) {
  return records.map((r) => JSON.stringify(r)).join('\n') + '\n';
}
