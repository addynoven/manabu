import { describe, expect, test } from 'bun:test';
import { pickStrategy, staleCacheKeys, warmableUrls } from '../sw/routing';

const origin = 'https://manabu.test';
const get = (path: string, mode = 'cors') => pickStrategy({ method: 'GET', url: origin + path, mode, selfOrigin: origin });

describe('pickStrategy', () => {
  test('hashed build assets and icons are cache-first', () => {
    expect(get('/_next/static/chunks/a.js')).toBe('cache-first');
    expect(get('/icons/icon-192.png')).toBe('cache-first');
  });
  test('content bundles and local strokes are stale-while-revalidate', () => {
    expect(get('/api/v1/content/manifest')).toBe('stale-while-revalidate');
    expect(get('/api/v1/content/curriculum')).toBe('stale-while-revalidate');
    expect(get('/content/strokes.json')).toBe('stale-while-revalidate');
  });
  test('other API calls, writes and cross-origin requests bypass the cache', () => {
    expect(get('/api/v1/srs/state')).toBe('network-only');
    expect(pickStrategy({ method: 'POST', url: origin + '/api/v1/content/x', mode: 'cors', selfOrigin: origin })).toBe('network-only');
    expect(pickStrategy({ method: 'GET', url: 'https://other.test/_next/static/a.js', mode: 'cors', selfOrigin: origin })).toBe('network-only');
  });
  test('page navigations use the offline-aware strategy', () => {
    expect(get('/review', 'navigate')).toBe('navigation');
  });
});

describe('cache housekeeping', () => {
  test('drops old shell caches but keeps the runtime cache and foreign caches', () => {
    const keys = ['manabu-shell-old', 'manabu-shell-new', 'manabu-runtime-v1', 'other-app'];
    expect(staleCacheKeys(keys, 'new')).toEqual(['manabu-shell-old']);
  });
  test('warms only same-origin build assets, deduplicated', () => {
    const urls = [
      origin + '/_next/static/a.js',
      origin + '/_next/static/a.js',
      origin + '/api/v1/srs/state',
      'https://cdn.test/_next/static/b.js',
      'not a url',
    ];
    expect(warmableUrls(urls, origin)).toEqual([origin + '/_next/static/a.js']);
  });
});
