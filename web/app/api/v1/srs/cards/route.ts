import { NextRequest, NextResponse } from 'next/server';
import { verifyAuthToken } from '@/features/auth/repositories/auth';
import { SrsRepository } from '@/features/srs/repositories/srsRepository';
import { AddCardsPayloadSchema } from '@/features/srs/models/srs.types';
import { checkRateLimit } from '@/core/network/rateLimit';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const authUser = await verifyAuthToken(req);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rl = await checkRateLimit(authUser.uid, 'srs.cards', {
      limit: 60,
      windowSeconds: 60,
      failClosed: true,
    });
    if (!rl.allowed) {
      return NextResponse.json({ error: 'Rate limit exceeded for adding cards' }, { status: 429 });
    }

    const parseResult = AddCardsPayloadSchema.safeParse(await req.json());
    if (!parseResult.success) {
      return NextResponse.json(
        { error: 'Invalid add-cards payload', details: parseResult.error.format() },
        { status: 400 }
      );
    }

    const added = await SrsRepository.seedUserCards(authUser.uid, parseResult.data.cards);
    return NextResponse.json({ success: true, added });
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Internal Server Error';
    console.error('[API /api/v1/srs/cards] Error:', err);
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
