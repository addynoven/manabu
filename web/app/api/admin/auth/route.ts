import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { checkRateLimit } from '@/core/network/rateLimit';
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_SECONDS,
  getAdminSecret,
  isAdminAuthConfigured,
  readAdminJwt,
  revokeAdminSession,
  signAdminJwt,
  storeAdminSession,
} from '@/features/admin/repositories/adminSession';

export const dynamic = 'force-dynamic';

function clientIp(req: NextRequest): string {
  return (
    req.headers.get('x-vercel-forwarded-for') ||
    req.headers.get('x-real-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    '127.0.0.1'
  );
}

function secretsMatch(candidate: string, expected: string): boolean {
  const hash = (value: string) => crypto.createHash('sha256').update(value).digest();
  return crypto.timingSafeEqual(hash(candidate), hash(expected));
}

export async function POST(req: NextRequest) {
  if (!isAdminAuthConfigured()) {
    console.error('[Admin Auth] ADMIN_SECRET and ADMIN_JWT_SECRET (>= 32 chars, different from ADMIN_SECRET) are required.');
    return NextResponse.json({ error: 'Admin login is not configured' }, { status: 503 });
  }

  const rl = await checkRateLimit(clientIp(req), 'admin.auth.login', {
    limit: 5,
    windowSeconds: 900,
    failClosed: true,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many failed login attempts. Locked for 15 minutes.' },
      { status: 429 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as { secret?: unknown };
  const adminSecret = getAdminSecret() as string;
  if (typeof body.secret !== 'string' || !secretsMatch(body.secret.trim(), adminSecret)) {
    return NextResponse.json({ error: 'Invalid admin secret' }, { status: 401 });
  }

  const sid = crypto.randomUUID();
  try {
    await storeAdminSession(sid);
  } catch (error) {
    console.error('[Admin Auth] Session store unavailable, refusing login:', error);
    return NextResponse.json({ error: 'Session store unavailable' }, { status: 503 });
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set(ADMIN_COOKIE_NAME, await signAdminJwt(sid), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: ADMIN_SESSION_SECONDS,
    path: '/',
  });
  return response;
}

export async function DELETE(req: NextRequest) {
  const token = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const claims = token ? await readAdminJwt(token) : null;
  if (claims) {
    await revokeAdminSession(claims.sid).catch((error) =>
      console.error('[Admin Auth] Session revoke failed:', error)
    );
  }
  const response = NextResponse.json({ success: true });
  response.cookies.delete(ADMIN_COOKIE_NAME);
  return response;
}
