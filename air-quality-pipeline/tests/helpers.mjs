import { HOURLY_VARS } from '../src/ingest/client.mjs';
import { CITIES } from '../src/ingest/cities.mjs';
import { addDays } from '../src/ingest/time.mjs';

const pad = (n) => String(n).padStart(2, '0');

/** Synthetic Open-Meteo response: `days` full days of hourly data starting at `startDate`. */
export function makeApi({ startDate, days, value = () => 10, aqi = () => 60, pm25 = () => 20 }) {
  const time = [];
  for (let d = 0; d < days; d++) {
    const date = addDays(startDate, d);
    for (let h = 0; h < 24; h++) time.push(`${date}T${pad(h)}:00`);
  }
  const hourly = { time };
  for (const v of HOURLY_VARS) {
    hourly[v] = time.map((t, i) => (v === 'us_aqi' ? aqi(i, t) : v === 'pm2_5' ? pm25(i, t) : value(i, t)));
  }
  return { timezone: 'Asia/Ho_Chi_Minh', utc_offset_seconds: 25200, hourly };
}

/** In-memory S3 replacement. */
export function fakeStorage({ failPutFor = () => false } = {}) {
  const objects = new Map();
  return {
    objects,
    async put({ bucket, key, body, contentType, cacheControl }) {
      if (failPutFor(bucket, key)) throw new Error(`put failed: ${bucket}/${key}`);
      objects.set(`${bucket}/${key}`, { body, contentType, cacheControl });
    },
    async getText({ bucket, key }) {
      return objects.get(`${bucket}/${key}`)?.body ?? null;
    },
  };
}

export function cityFromUrl(url) {
  const lat = Number(new URL(url).searchParams.get('latitude'));
  return CITIES.find((c) => c.lat === lat);
}

/** fetch replacement; `respond(city, url)` returns data, a Response, or throws. */
export function fakeFetch(respond) {
  const calls = [];
  const fn = async (url) => {
    calls.push(String(url));
    const out = await respond(cityFromUrl(url), new URL(url));
    return out instanceof Response ? out : new Response(JSON.stringify(out), { status: 200 });
  };
  fn.calls = calls;
  return fn;
}

export const CONFIG = { dataBucket: 'data-bkt', webBucket: 'web-bkt', dashboardKey: 'data/dashboard.json' };

export function makeDeps({ now, fetchImpl, storage = fakeStorage() }) {
  const logs = [];
  const emf = [];
  return {
    deps: {
      config: CONFIG,
      storage,
      now: () => new Date(now),
      fetchImpl,
      sleep: async () => {},
      log: (e) => logs.push(e),
      emit: (line) => emf.push(JSON.parse(line)),
    },
    storage,
    logs,
    emf,
  };
}
