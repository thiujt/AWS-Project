export const HOURLY_VARS = Object.freeze([
  'pm10',
  'pm2_5',
  'carbon_monoxide',
  'nitrogen_dioxide',
  'sulphur_dioxide',
  'ozone',
  'us_aqi',
]);

export const DEFAULT_API_BASE_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';

export class ApiError extends Error {
  constructor(message, { status = null, retryable = false } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.retryable = retryable;
  }
}

export function buildUrl(city, range, baseUrl = DEFAULT_API_BASE_URL) {
  const url = new URL(baseUrl);
  url.searchParams.set('latitude', String(city.lat));
  url.searchParams.set('longitude', String(city.lon));
  url.searchParams.set('hourly', HOURLY_VARS.join(','));
  url.searchParams.set('timezone', 'Asia/Ho_Chi_Minh');
  if (range.pastDays != null) {
    url.searchParams.set('past_days', String(range.pastDays));
    url.searchParams.set('forecast_days', String(range.forecastDays ?? 1));
  } else {
    url.searchParams.set('start_date', range.startDate);
    url.searchParams.set('end_date', range.endDate);
  }
  return url;
}

const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function toApiError(err) {
  if (err instanceof ApiError) return err;
  if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
    return new ApiError('request timed out', { retryable: true });
  }
  if (err instanceof SyntaxError) return new ApiError('invalid JSON body', { retryable: false });
  return new ApiError(`network error: ${err?.message ?? err}`, { retryable: true });
}

/**
 * Fetch hourly air-quality data for one city.
 * Retries only on timeouts, network errors, HTTP 429 and 5xx.
 */
export async function fetchAirQuality(
  city,
  range,
  { baseUrl, fetchImpl = globalThis.fetch, timeoutMs = 8000, retries = 1, sleep = defaultSleep } = {},
) {
  const url = buildUrl(city, range, baseUrl);
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetchImpl(url, {
        signal: AbortSignal.timeout(timeoutMs),
        headers: { accept: 'application/json' },
      });
      if (!res.ok) {
        let reason = '';
        try {
          reason = (await res.json())?.reason ?? '';
        } catch {
          // body is not JSON; status code is enough
        }
        throw new ApiError(`HTTP ${res.status}${reason ? `: ${reason}` : ''}`, {
          status: res.status,
          retryable: res.status === 429 || res.status >= 500,
        });
      }
      return await res.json();
    } catch (err) {
      const apiErr = toApiError(err);
      if (!apiErr.retryable || attempt >= retries) throw apiErr;
      await sleep(500 * (attempt + 1));
    }
  }
}
