import { NextResponse } from 'next/server';
import { query } from '@/core/db/postgres';
import { isCacheShared } from '@/core/db/valkey';

export const dynamic = 'force-dynamic';

const DEFAULT_FLAGS = { social: true, duels: true, minAppVersion: 1 };

export async function GET() {
  try {
    const res = await query('SELECT value FROM manabu.app_config WHERE key = $1', ['flags']);
    const stored = (res.rows[0]?.value ?? DEFAULT_FLAGS) as typeof DEFAULT_FLAGS;
    // Live duels need state shared across serverless instances; without a real cache they are off.
    const config = { ...stored, duels: stored.duels && isCacheShared() };

    return NextResponse.json(config, {
      headers: { 'Cache-Control': 's-maxage=60, stale-while-revalidate=300' },
    });
  } catch (error) {
    console.error('[API Config] Error:', error);
    return NextResponse.json(
      { error: { code: 'backend_unavailable', message: 'Configuration store is unreachable' } },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
