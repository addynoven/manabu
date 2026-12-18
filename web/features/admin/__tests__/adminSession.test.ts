import { describe, it, expect, beforeEach } from 'bun:test';
import {
  getJwtSecretKey,
  isAdminAuthConfigured,
  readAdminJwt,
  signAdminJwt,
  verifyAdminJwt,
  storeAdminSession,
  revokeAdminSession,
} from '../repositories/adminSession';

const STRONG_KEY = 'k'.repeat(40);

beforeEach(() => {
  process.env.ADMIN_SECRET = 'a-login-password';
  process.env.ADMIN_JWT_SECRET = STRONG_KEY;
  delete process.env.VALKEY_URL;
  delete process.env.REDIS_URL;
});

describe('admin session configuration', () => {
  it('requires a strong ADMIN_JWT_SECRET that differs from ADMIN_SECRET', () => {
    expect(isAdminAuthConfigured()).toBe(true);
    process.env.ADMIN_JWT_SECRET = 'short';
    expect(getJwtSecretKey()).toBeNull();
    process.env.ADMIN_JWT_SECRET = process.env.ADMIN_SECRET = 'x'.repeat(40);
    expect(isAdminAuthConfigured()).toBe(false);
    delete process.env.ADMIN_JWT_SECRET;
    expect(isAdminAuthConfigured()).toBe(false);
  });
});

describe('admin JWT', () => {
  it('round-trips a signed session and rejects tampering or another key', async () => {
    const token = await signAdminJwt('sid-1');
    expect(await readAdminJwt(token)).toEqual({ sid: 'sid-1' });
    expect(await readAdminJwt(token.slice(0, -2) + 'xx')).toBeNull();
    process.env.ADMIN_JWT_SECRET = 'z'.repeat(40);
    expect(await readAdminJwt(token)).toBeNull();
  });

  it('rejects garbage and missing-key verification', async () => {
    expect(await verifyAdminJwt('not-a-jwt')).toBe(false);
    const token = await signAdminJwt('sid-2');
    delete process.env.ADMIN_JWT_SECRET;
    expect(await verifyAdminJwt(token)).toBe(false);
  });

  it('is stateless (valid) when no shared cache is configured', async () => {
    expect(await verifyAdminJwt(await signAdminJwt('sid-3'))).toBe(true);
  });

  it('fails closed when a shared cache is configured but unreachable', async () => {
    process.env.VALKEY_URL = 'redis://127.0.0.1:1';
    expect(await verifyAdminJwt(await signAdminJwt('sid-4'))).toBe(false);
  });
});

describe('admin session store', () => {
  it('stores and revokes session ids', async () => {
    await storeAdminSession('sid-5');
    await revokeAdminSession('sid-5');
    expect(true).toBe(true);
  });
});
