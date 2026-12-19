import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyAuthToken } from '@/features/auth/repositories/auth';
import { submitAnswer } from '@/features/duels/repositories/duels';

export const dynamic = 'force-dynamic';

const AnswerSchema = z.object({
  round: z.number().int().min(0),
  /** Legacy claim, only used when no `choice` is sent. */
  correct: z.boolean().default(false),
  /** Chosen option index (kanji duel) or slapped card id (karuta); the server scores it against the stored deck. */
  choice: z.union([z.number().int().min(0), z.string().min(1).max(64)]).nullable().optional(),
  reactionMs: z.number().min(0).max(60000).nullable().optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await verifyAuthToken(req);
  if (!user) {
    return NextResponse.json(
      { error: { code: 'unauthorized', message: 'Missing or invalid token' } },
      { status: 401 }
    );
  }

  const { id } = await params;
  if (!id) {
    return NextResponse.json(
      { error: { code: 'validation_failed', message: 'Missing match ID' } },
      { status: 422 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: { code: 'validation_failed', message: 'Invalid JSON body' } },
      { status: 422 }
    );
  }

  const parsed = AnswerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: 'validation_failed', message: parsed.error.message } },
      { status: 422 }
    );
  }

  const { round, correct, reactionMs, choice } = parsed.data;

  try {
    const state = await submitAnswer(id, user.uid, round, correct, reactionMs ?? null, choice);
    return NextResponse.json({ state });
  } catch (error: any) {
    const msg = error?.message || '';
    if (msg.includes('not found')) {
      return NextResponse.json(
        { error: { code: 'not_found', message: msg } },
        { status: 404 }
      );
    }
    if (msg.includes('Unauthorized')) {
      return NextResponse.json(
        { error: { code: 'forbidden', message: msg } },
        { status: 403 }
      );
    }

    console.error('[API Duel Answer] Error:', error);
    return NextResponse.json(
      { error: { code: 'server_error', message: 'Failed to record answer' } },
      { status: 500 }
    );
  }
}
