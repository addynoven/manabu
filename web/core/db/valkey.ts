import { Redis } from 'ioredis';
import { MemoryCache } from './memoryCache';

export type CacheClient = Pick<
  Redis,
  | 'get' | 'set' | 'setex' | 'del' | 'exists' | 'expire' | 'incr' | 'keys'
  | 'hset' | 'hsetnx' | 'hgetall' | 'rpush' | 'lpush' | 'lpop' | 'lrange' | 'lrem'
  | 'sadd' | 'srem' | 'smembers' | 'eval'
>;

let valkeyClient: Redis | null = null;
let memoryClient: MemoryCache | null = null;

export function getCacheUrl(): string | undefined {
  return process.env.VALKEY_URL || process.env.REDIS_URL || undefined;
}

/** True when a real, shared Valkey/Redis is configured (not the in-process fallback). */
export function isCacheShared(): boolean {
  return Boolean(getCacheUrl());
}

/**
 * Returns the shared Valkey client when VALKEY_URL is set, otherwise an
 * in-process MemoryCache. A configured-but-unreachable Valkey still throws
 * from individual commands, so callers keep their own fail-open/closed policy.
 */
export function getValkey(): CacheClient {
  const url = getCacheUrl();
  if (!url) {
    memoryClient ??= new MemoryCache();
    return memoryClient as unknown as CacheClient;
  }
  if (valkeyClient) return valkeyClient;

  valkeyClient = new Redis(url, {
    maxRetriesPerRequest: 1,
    enableReadyCheck: false,
    lazyConnect: true,
    connectTimeout: 3000,
    tls: url.startsWith('rediss://') ? {} : undefined,
  });
  valkeyClient.on('error', (err) => {
    console.error('[Valkey] Redis connection error:', err.message);
  });
  return valkeyClient;
}

export type CacheStatus = 'ok' | 'memory' | 'error';

export async function pingCache(): Promise<CacheStatus> {
  if (!isCacheShared()) return 'memory';
  try {
    const client = getValkey() as Redis;
    const reply = await Promise.race([
      client.ping(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000)),
    ]);
    return reply === 'PONG' ? 'ok' : 'error';
  } catch {
    return 'error';
  }
}
