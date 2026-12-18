import { NextResponse, NextRequest } from 'next/server';
import { ADMIN_COOKIE_NAME, readAdminJwt } from '@/features/admin/repositories/adminSession';

const ADMIN_LOGIN_PATH = '/api/admin/auth';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Live duels keep match state in the cache; without a shared Valkey it would be
  // lost between serverless instances, so refuse honestly instead of misbehaving.
  if (pathname.startsWith('/api/v1/duels') && !(process.env.VALKEY_URL || process.env.REDIS_URL)) {
    return NextResponse.json(
      { error: { code: 'duels_unavailable', message: 'Live duels need a Valkey/Redis cache, which is not configured' } },
      { status: 503 }
    );
  }

  // The /admin page renders its own login form and the login endpoint must be
  // reachable without a session; every other admin API call needs a valid signed
  // session cookie (revocation is re-checked inside each route).
  const isAdminApi = pathname.startsWith('/api/admin') && pathname !== ADMIN_LOGIN_PATH;
  if (isAdminApi) {
    const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    const claims = token ? await readAdminJwt(token) : null;
    if (!claims) {
      return NextResponse.json({ error: 'Unauthorized admin access' }, { status: 401 });
    }
  }

  // Protected user pages: expose whether a session cookie exists.
  const protectedPaths = ['/review', '/arcade', '/friends', '/settings', '/cram'];
  if (protectedPaths.some((path) => pathname.startsWith(path))) {
    const response = NextResponse.next();
    if (request.cookies.get('manabu_session')?.value || request.cookies.get('manabu_user')?.value) {
      response.headers.set('x-manabu-session', 'active');
    }
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/review/:path*',
    '/arcade/:path*',
    '/friends/:path*',
    '/settings/:path*',
    '/cram/:path*',
    '/api/admin/:path*',
    '/api/v1/duels/:path*',
  ],
};
