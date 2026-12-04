// Vietnam uses a fixed UTC+7 offset with no daylight saving time.
const VN_OFFSET_MS = 7 * 3600 * 1000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const pad = (n) => String(n).padStart(2, '0');

/** Vietnam-local date parts for an instant. */
export function vnParts(instant) {
  const d = new Date(instant.getTime() + VN_OFFSET_MS);
  const date = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  const hour = d.getUTCHours();
  return { date, hour, isoHour: `${date}T${pad(hour)}:00` };
}

/** "2026-12-02T08:00" (Vietnam local) -> "2026-12-02T01:00:00Z" */
export function localIsoToUtcIso(localIso) {
  const [datePart, timePart] = localIso.split('T');
  const [y, m, d] = datePart.split('-').map(Number);
  const [hh, mm] = timePart.split(':').map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh, mm) - VN_OFFSET_MS).toISOString().replace('.000Z', 'Z');
}

export function isValidDate(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

export function addDays(date, n) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** Inclusive list of dates from start to end. */
export function dateRange(start, end) {
  const out = [];
  for (let d = start; d <= end; d = addDays(d, 1)) out.push(d);
  return out;
}

export function toIsoSeconds(instant) {
  return instant.toISOString().replace(/\.\d{3}Z$/, 'Z');
}
