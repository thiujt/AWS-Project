// Upload the static dashboard to the private web bucket and invalidate CloudFront.
// Only an explicit allow-list is uploaded: dev fixtures and data/ are never touched.
//
//   node scripts/deploy-web.mjs [--stack aqi-pipeline] [--region ap-southeast-2] [--profile fcaj-workshop]
import { existsSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { aws, cliArgs, stackOutputs } from './lib/aws.mjs';

const WEB_DIR = fileURLToPath(new URL('../web/', import.meta.url));
const PAGES = ['index.html', 'about.html'];
const ASSET_DIR = 'assets';

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

function filesToUpload() {
  const files = PAGES.map((p) => join(WEB_DIR, p)).filter(existsSync);
  if (!files.some((f) => f.endsWith('index.html'))) throw new Error('web/index.html not found');
  const assets = join(WEB_DIR, ASSET_DIR);
  if (existsSync(assets)) files.push(...walk(assets));
  return files;
}

const { stack, ...awsOptions } = cliArgs();
const out = stackOutputs(stack, awsOptions);
const bucket = out.WebBucketName;
const distributionId = out.DistributionId;
if (!bucket || !distributionId) throw new Error(`stack ${stack} has no WebBucketName/DistributionId outputs`);

for (const file of filesToUpload()) {
  const key = relative(WEB_DIR, file).split(sep).join('/');
  const ext = extname(file).toLowerCase();
  const contentType = CONTENT_TYPES[ext];
  if (!contentType) {
    console.warn(`skip (unknown type): ${key}`);
    continue;
  }
  // HTML, CSS and JS must be refreshed together: file names carry no version, and an invalidation
  // does not clear browser caches. Fonts and icons rarely change.
  const cacheControl = ['.html', '.css', '.js'].includes(ext) ? 'public, max-age=60' : 'public, max-age=86400';
  aws(
    ['s3', 'cp', file, `s3://${bucket}/${key}`, '--content-type', contentType, '--cache-control', cacheControl, '--only-show-errors'],
    { ...awsOptions, json: false },
  );
  console.log(`uploaded ${key}`);
}

const inv = aws(
  ['cloudfront', 'create-invalidation', '--distribution-id', distributionId, '--paths', '/', '/index.html', '/about.html', '/assets/*'],
  awsOptions,
);
console.log(`invalidation ${inv.Invalidation.Id} (${inv.Invalidation.Status})`);
console.log(`site: ${out.WebsiteUrl}`);
