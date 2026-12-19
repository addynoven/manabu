/**
 * In-process stand-in for the subset of ioredis commands Manabu uses.
 *
 * Used only when VALKEY_URL is not configured. State lives in one server
 * instance, so on serverless hosting it is NOT shared between instances and is
 * lost on cold start. That is acceptable for caches and best-effort rate
 * limits; it is not acceptable for cross-request game state (see isCacheShared).
 */
interface Entry {
  value: string | Record<string, string> | string[] | Set<string>;
  expiresAt: number | null;
}

type SetFlag = string | number;

export class MemoryCache {
  private readonly store = new Map<string, Entry>();

  private read(key: string): Entry | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt !== null && Date.now() >= entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    return entry;
  }

  private ensure<T extends Entry['value']>(key: string, create: () => T): T {
    const existing = this.read(key);
    if (existing) return existing.value as T;
    const value = create();
    this.store.set(key, { value, expiresAt: null });
    return value;
  }

  async get(key: string): Promise<string | null> {
    const entry = this.read(key);
    return typeof entry?.value === 'string' ? entry.value : null;
  }

  async set(key: string, value: string, ...flags: SetFlag[]): Promise<'OK' | null> {
    const upper = flags.map((flag) => String(flag).toUpperCase());
    if (upper.includes('NX') && this.read(key)) return null;
    const exIndex = upper.indexOf('EX');
    const ttlSeconds = exIndex >= 0 ? Number(flags[exIndex + 1]) : null;
    this.store.set(key, {
      value: String(value),
      expiresAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : null,
    });
    return 'OK';
  }

  async setex(key: string, ttlSeconds: number, value: string): Promise<'OK'> {
    await this.set(key, value, 'EX', ttlSeconds);
    return 'OK';
  }

  async del(...keys: string[]): Promise<number> {
    return keys.filter((key) => this.store.delete(key)).length;
  }

  async exists(...keys: string[]): Promise<number> {
    return keys.filter((key) => this.read(key)).length;
  }

  async expire(key: string, ttlSeconds: number): Promise<number> {
    const entry = this.read(key);
    if (!entry) return 0;
    entry.expiresAt = Date.now() + ttlSeconds * 1000;
    return 1;
  }

  async incr(key: string): Promise<number> {
    const entry = this.read(key);
    const next = Number(typeof entry?.value === 'string' ? entry.value : 0) + 1;
    this.store.set(key, { value: String(next), expiresAt: entry?.expiresAt ?? null });
    return next;
  }

  async keys(pattern: string): Promise<string[]> {
    const matcher = new RegExp(
      '^' + pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$'
    );
    return [...this.store.keys()].filter((key) => this.read(key) && matcher.test(key));
  }

  async hset(
    key: string,
    first: string | Record<string, unknown>,
    second?: unknown
  ): Promise<number> {
    const hash = this.ensure<Record<string, string>>(key, () => ({}));
    const fields = typeof first === 'string' ? { [first]: second } : first;
    for (const [field, value] of Object.entries(fields)) hash[field] = String(value);
    return Object.keys(fields).length;
  }

  async hsetnx(key: string, field: string, value: unknown): Promise<number> {
    const hash = this.ensure<Record<string, string>>(key, () => ({}));
    if (field in hash) return 0;
    hash[field] = String(value);
    return 1;
  }

  async hgetall(key: string): Promise<Record<string, string>> {
    const entry = this.read(key);
    return entry && typeof entry.value === 'object' && !Array.isArray(entry.value) && !(entry.value instanceof Set)
      ? { ...(entry.value as Record<string, string>) }
      : {};
  }

  async rpush(key: string, ...values: string[]): Promise<number> {
    const list = this.ensure<string[]>(key, () => []);
    list.push(...values.map(String));
    return list.length;
  }

  async lpush(key: string, ...values: string[]): Promise<number> {
    const list = this.ensure<string[]>(key, () => []);
    list.unshift(...values.map(String));
    return list.length;
  }

  async lpop(key: string): Promise<string | null> {
    const list = this.read(key)?.value;
    return Array.isArray(list) ? (list.shift() ?? null) : null;
  }

  async lrange(key: string, start: number, stop: number): Promise<string[]> {
    const list = this.read(key)?.value;
    if (!Array.isArray(list)) return [];
    return list.slice(start, stop === -1 ? undefined : stop + 1);
  }

  async lrem(key: string, count: number, value: string): Promise<number> {
    const list = this.read(key)?.value;
    if (!Array.isArray(list)) return 0;
    const before = list.length;
    const kept = list.filter((item) => item !== value);
    list.splice(0, list.length, ...kept);
    return before - list.length;
  }

  async sadd(key: string, ...members: string[]): Promise<number> {
    const set = this.ensure<Set<string>>(key, () => new Set());
    const before = set.size;
    members.forEach((member) => set.add(String(member)));
    return set.size - before;
  }

  async srem(key: string, ...members: string[]): Promise<number> {
    const set = this.read(key)?.value;
    if (!(set instanceof Set)) return 0;
    return members.filter((member) => set.delete(member)).length;
  }

  async smembers(key: string): Promise<string[]> {
    const set = this.read(key)?.value;
    return set instanceof Set ? [...set] : [];
  }

  /**
   * Only the match "waiting -> live" compare-and-set script is supported; any
   * other script is a programming error and must fail loudly.
   */
  async eval(script: string, _keyCount: number, key: string, startedAt: string): Promise<number> {
    if (!script.includes("'waiting'") || !script.includes("'startedAt'")) {
      throw new Error('MemoryCache.eval only supports the match CAS script');
    }
    // No awaits between read and write: this must stay atomic like a Redis Lua script.
    const entry = this.read(key);
    const hash = entry?.value as Record<string, string> | undefined;
    if (!hash || hash.status !== 'waiting') return 0;
    hash.status = 'live';
    hash.startedAt = startedAt;
    return 1;
  }
}
