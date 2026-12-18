import { jwtVerify, SignJWT } from 'jose';
import type { NextRequest } from 'next/server';
import { getValkey, isCacheShared } from '@/core/db/valkey';

export const ADMIN_COOKIE_NAME = 'manabu_admin_session';
export const ADMIN_SESSION_SECONDS = 60 * 60 * 24;
const MIN_JWT_SECRET_LENGTH = 32;

const sessionKey = (sid: string) => `manabu:admin:session:${sid}`;

export function getAdminSecret(): string | null {
  const secret = process.env.ADMIN_SECRET?.trim();
  return secret ? secret : null;
}

/**
 * The signing key is independent of ADMIN_SECRET (the login password).
 * Returns null when ADMIN_JWT_SECRET is missing, too short, or equal to the
 * password: admin auth then stays disabled instead of deriving a weak key.
 */
export function getJwtSecretKey(): Uint8Array | null {
  const key = process.env.ADMIN_JWT_SECRET?.trim();
  if (!key || key.length < MIN_JWT_SECRET_LENGTH || key === getAdminSecret()) return null;
  return new TextEncoder().encode(key);
}

export function isAdminAuthConfigured(): boolean {
  return getAdminSecret() !== null && getJwtSecretKey() !== null;
}

export async function signAdminJwt(sid: string): Promise<string> {
  const key = getJwtSecretKey();
  if (!key) throw new Error('ADMIN_JWT_SECRET is not configured');
  return new SignJWT({ role: 'admin', sid })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${ADMIN_SESSION_SECONDS}s`)
    .sign(key);
}

/** Verifies only the signature, expiry and claims. Used by the proxy. */
export async function readAdminJwt(token: string): Promise<{ sid: string } | null> {
  const key = getJwtSecretKey();
  if (!key) return null;
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ['HS256'] });
    if (payload.role !== 'admin' || typeof payload.sid !== 'string' || !payload.sid) return null;
    return { sid: payload.sid };
  } catch {
    return null;
  }
}

export async function storeAdminSession(sid: string): Promise<void> {
  await getValkey().set(sessionKey(sid), 'active', 'EX', ADMIN_SESSION_SECONDS);
}

export async function revokeAdminSession(sid: string): Promise<void> {
  await getValkey().del(sessionKey(sid));
}

/**
 * Signature check plus server-side revocation check. Fails CLOSED: if a shared
 * Valkey is configured but unreachable, the session is rejected. Without any
 * shared cache the session is stateless (24 h JWT, no instant revocation).
 */
export async function verifyAdminJwt(token: string): Promise<boolean> {
  const claims = await readAdminJwt(token);
  if (!claims) return false;
  if (!isCacheShared()) return true;
  try {
    return (await getValkey().exists(sessionKey(claims.sid))) === 1;
  } catch {
    return false;
  }
}

export async function isAdminRequest(req: NextRequest): Promise<boolean> {
  const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return token ? verifyAdminJwt(token) : false;
}
