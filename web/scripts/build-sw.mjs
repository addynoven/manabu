import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const SHELL_URLS = ['/', '/offline.html', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];

const contentHash = createHash('sha256')
  .update(readFileSync('public/content/strokes.json'))
  .update(readFileSync('public/offline.html'))
  .digest('hex')
  .slice(0, 12);
const buildId = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ?? contentHash;

const result = await Bun.build({
  entrypoints: ['features/pwa/sw/serviceWorker.ts'],
  outdir: 'public',
  naming: 'sw.js',
  minify: true,
  target: 'browser',
  define: {
    BUILD_ID: JSON.stringify(buildId),
    PRECACHE_URLS: JSON.stringify(SHELL_URLS),
  },
});

if (!result.success) {
  console.error(result.logs);
  process.exit(1);
}
console.log(`[build-sw] public/sw.js built (build ${buildId})`);
