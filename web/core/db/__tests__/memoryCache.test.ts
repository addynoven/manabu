import { describe, it, expect } from 'bun:test';
import { MemoryCache } from '../memoryCache';

describe('MemoryCache', () => {
  it('supports set NX, EX expiry and incr', async () => {
    const cache = new MemoryCache();
    expect(await cache.set('k', '1', 'EX', 5, 'NX')).toBe('OK');
    expect(await cache.set('k', '2', 'EX', 5, 'NX')).toBeNull();
    expect(await cache.incr('n')).toBe(1);
    expect(await cache.incr('n')).toBe(2);
    await cache.set('gone', 'x', 'EX', 1);
    const realNow = Date.now;
    Date.now = () => realNow() + 2000;
    try {
      expect(await cache.get('gone')).toBeNull();
    } finally {
      Date.now = realNow;
    }
  });

  it('supports hashes, lists, sets and key patterns', async () => {
    const cache = new MemoryCache();
    await cache.hset('h', { a: 1, b: 'x' });
    expect(await cache.hsetnx('h', 'a', 9)).toBe(0);
    expect(await cache.hgetall('h')).toEqual({ a: '1', b: 'x' });
    await cache.rpush('l', 'a', 'b', 'a');
    expect(await cache.lrem('l', 0, 'a')).toBe(2);
    expect(await cache.lrange('l', 0, -1)).toEqual(['b']);
    await cache.sadd('s', 'x', 'y');
    expect(await cache.srem('s', 'x')).toBe(1);
    expect(await cache.smembers('s')).toEqual(['y']);
    expect(await cache.keys('s*')).toEqual(['s']);
  });

  it('refuses unknown Lua scripts instead of guessing', async () => {
    await expect(new MemoryCache().eval('return 1', 0, 'k', '1')).rejects.toThrow();
  });
});
