import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, dateRange, isValidDate, localIsoToUtcIso, vnParts } from '../src/ingest/time.mjs';

test('vnParts converts UTC to Vietnam local date and hour', () => {
  assert.deepEqual(vnParts(new Date('2026-12-01T18:30:00Z')), {
    date: '2026-12-02',
    hour: 1,
    isoHour: '2026-12-02T01:00',
  });
});

test('localIsoToUtcIso subtracts 7 hours across midnight', () => {
  assert.equal(localIsoToUtcIso('2026-12-02T03:00'), '2026-12-01T20:00:00Z');
});

test('isValidDate rejects malformed and impossible dates', () => {
  assert.ok(isValidDate('2026-02-28'));
  assert.ok(!isValidDate('2026-02-30'));
  assert.ok(!isValidDate('2026-2-1'));
  assert.ok(!isValidDate(undefined));
});

test('addDays and dateRange handle month boundaries', () => {
  assert.equal(addDays('2026-11-30', 1), '2026-12-01');
  assert.deepEqual(dateRange('2026-12-30', '2027-01-01'), ['2026-12-30', '2026-12-31', '2027-01-01']);
});
