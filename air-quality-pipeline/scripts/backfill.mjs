// Load historical data in batches of up to 30 days and CITY_CONCURRENCY locations per invocation.
//
//   node scripts/backfill.mjs                         # last ~90 days before the hourly window
//   node scripts/backfill.mjs --start 2026-09-01 --end 2026-11-30 [--cities hanoi,hcm]
import { readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CITIES, CITY_CONCURRENCY, findCity } from '../src/ingest/cities.mjs';
import { addDays, vnParts } from '../src/ingest/time.mjs';
import { aws, cliArgs, stackOutputs } from './lib/aws.mjs';

const CHUNK_DAYS = 30;

const args = cliArgs({
  start: { type: 'string' },
  end: { type: 'string' },
  cities: { type: 'string' },
});

const today = vnParts(new Date()).date;
const end = args.end ?? addDays(today, -2); // the hourly job owns yesterday and today
const start = args.start ?? addDays(end, -89);
const cities = args.cities === undefined
  ? CITIES.map(({ id }) => id)
  : [...new Set(args.cities.split(',').map((id) => id.trim()))];
for (const id of cities) {
  if (!findCity(id)) throw new Error(`unknown city: ${id}`);
}

const awsOptions = { region: args.region, profile: args.profile };
const fn = stackOutputs(args.stack, awsOptions).IngestFunctionName;
if (!fn) throw new Error(`stack ${args.stack} has no IngestFunctionName output`);

const outFile = join(tmpdir(), `aqi-backfill-${process.pid}.json`);
let failed = false;

try {
  for (let chunkStart = start; chunkStart <= end; chunkStart = addDays(chunkStart, CHUNK_DAYS)) {
    const candidate = addDays(chunkStart, CHUNK_DAYS - 1);
    const chunkEnd = candidate < end ? candidate : end;
    for (let index = 0; index < cities.length; index += CITY_CONCURRENCY) {
      const batch = cities.slice(index, index + CITY_CONCURRENCY);
      const payload = JSON.stringify({ mode: 'backfill', start_date: chunkStart, end_date: chunkEnd, cities: batch });
      process.stdout.write(`backfill ${chunkStart} .. ${chunkEnd} [${batch.join(', ')}] ... `);

      const meta = aws(
        ['lambda', 'invoke', '--function-name', fn, '--cli-binary-format', 'raw-in-base64-out',
          '--cli-read-timeout', '180', '--payload', payload, outFile],
        awsOptions,
      );
      const body = JSON.parse(readFileSync(outFile, 'utf8'));
      if (meta.FunctionError) {
        failed = true;
        console.log(`FAILED: ${body.errorMessage ?? JSON.stringify(body)}`);
      } else {
        console.log(`ok, ${body.filesWritten} files`);
      }
    }
  }
} finally {
  rmSync(outFile, { force: true });
}

if (failed) {
  console.error('Some chunks failed. Check CloudWatch Logs; re-running is safe (files are overwritten).');
  process.exit(1);
}
