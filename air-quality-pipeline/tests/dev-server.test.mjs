import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { copyFile, cp, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

test('dashboard preview survives a missing fixture and serves the fixture and local font', { timeout: 10_000 }, async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'aqi-preview-'));
  const font = 'assets/fonts/bricolage-grotesque/latin-wght-normal.woff2';
  const dashboard = 'dev-fixtures/dashboard.json';
  const copyFromRepo = (source, destination) => copyFile(new URL(`../${source}`, import.meta.url), join(dir, destination));
  let child;
  t.after(async () => {
    if (child?.pid && child.exitCode === null && child.signalCode === null) {
      const closed = once(child, 'close');
      child.kill();
      await closed;
    }
    await rm(dir, { recursive: true });
  });

  await mkdir(join(dir, 'scripts'));
  await mkdir(join(dir, 'web', 'assets', 'fonts', 'bricolage-grotesque'), { recursive: true });
  await mkdir(join(dir, 'web', 'dev-fixtures'));
  await cp(fileURLToPath(new URL('../src/ingest', import.meta.url)), join(dir, 'src', 'ingest'), { recursive: true });
  await copyFromRepo('scripts/dev-server.mjs', 'scripts/dev-server.mjs');
  await copyFromRepo(`web/${font}`, `web/${font}`);
  child = spawn(process.execPath, ['scripts/dev-server.mjs', '--port', '0'], { cwd: dir, signal: t.signal });
  const [banner] = await once(child.stdout, 'data', { signal: t.signal });
  const [, port] = /localhost:(\d+)/.exec(String(banner));
  const url = `http://127.0.0.1:${port}`;

  const missing = await fetch(`${url}/data/dashboard.json`);
  assert.equal(missing.status, 404);
  assert.equal(await missing.text(), 'Not found');

  await copyFromRepo(`web/${dashboard}`, `web/${dashboard}`);
  const response = await fetch(`${url}/data/dashboard.json`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('x-aqi-data-mode'), 'fixture');
  assert.equal((await response.json()).schemaVersion, 1);

  const asset = await fetch(`${url}/${font}`);
  assert.equal(asset.status, 200);
  assert.equal(asset.headers.get('content-type'), 'font/woff2');
  assert.equal(asset.headers.get('x-content-type-options'), 'nosniff');
  await asset.arrayBuffer();
});
