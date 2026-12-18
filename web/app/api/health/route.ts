import { NextResponse } from 'next/server';
import { query } from '@/core/db/postgres';
import { pingCache, type CacheStatus } from '@/core/db/valkey';

export const dynamic = 'force-dynamic';

type DatabaseStatus = 'ok' | 'error';

async function pingDatabase(): Promise<DatabaseStatus> {
  try {
    await query('SELECT 1');
    return 'ok';
  } catch (error) {
    console.error('[API Health] Database check failed:', error instanceof Error ? error.message : error);
    return 'error';
  }
}

/**
 * Liveness + dependency check. 503 when the database or a configured cache is
 * down. cache="memory" means no Valkey is configured (degraded, not failing).
 */
export async function GET() {
  const [database, cache]: [DatabaseStatus, CacheStatus] = await Promise.all([
    pingDatabase(),
    pingCache(),
  ]);
  const healthy = database === 'ok' && cache !== 'error';

  return NextResponse.json(
    { status: healthy ? 'ok' : 'unavailable', database, cache },
    { status: healthy ? 200 : 503, headers: { 'Cache-Control': 'no-store' } }
  );
}
