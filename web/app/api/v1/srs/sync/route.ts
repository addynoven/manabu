import { NextRequest, NextResponse } from 'next/server';
import { SyncRequestSchema } from '@manabu/core';
import { verifyAuthToken } from '@/features/auth/repositories/auth';
import { syncSrsState } from '@/features/srs/repositories/srsSyncRepository';
import { checkRateLimit } from '@/core/network/rateLimit';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const authUser = await verifyAuthToken(req);
  if (!authUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const limit = await checkRateLimit(authUser.uid, 'srs.sync', { limit: 60, windowSeconds: 60, failClosed: true });
  if (!limit.allowed) return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });

  const parsed = SyncRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid sync payload', details: parsed.error.format() }, { status: 400 });
  }

  try {
    return NextResponse.json(await syncSrsState(authUser.uid, parsed.data));
  } catch (err: unknown) {
    console.error('[API /api/v1/srs/sync] Error:', err);
    return NextResponse.json({ error: 'Sync failed' }, { status: 500 });
  }
}
