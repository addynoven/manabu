import { describe, it, expect, mock, beforeEach } from 'bun:test';

// Duel state lives in the cache; with no VALKEY_URL the in-process MemoryCache is
// used, so these tests run the real logic without Redis. Postgres is mocked out
// (it is only used for profile display data).
mock.module('@/core/db/postgres', () => ({
  query: async () => ({ rows: [] }),
  withTransaction: async () => undefined,
  getDbPool: () => ({}),
}));
delete process.env.VALKEY_URL;
delete process.env.REDIS_URL;

const duels = await import('../repositories/duels');
const { getValkey } = await import('@/core/db/valkey');

let seed = 0;
const uid = (label: string) => `${label}_${Date.now()}_${seed++}`;
const deck = Array.from({ length: 3 }, (_, i) => ({ q: `q${i}` }));

describe('duels: invitations', () => {
  it('rejects self-play and oversized decks', async () => {
    const a = uid('a');
    await expect(duels.createMatch('kanjiDuel', a, a, deck)).rejects.toThrow('Self-play');
    await expect(
      duels.createMatch('kanjiDuel', a, uid('b'), ['x'.repeat(21000)])
    ).rejects.toThrow('20KB');
  });

  it('puts a created match in the target inbox until declined', async () => {
    const [a, b] = [uid('a'), uid('b')];
    const { id } = await duels.createMatch('kanjiDuel', a, b, deck);
    expect((await duels.getInboxMatches(b)).map((m) => m.id)).toContain(id);
    await duels.declineMatch(id, b);
    expect(await duels.getInboxMatches(b)).toEqual([]);
  });
});

describe('duels: accept compare-and-set', () => {
  it('lets only the invited player accept, and only once', async () => {
    const [a, b, c] = [uid('a'), uid('b'), uid('c')];
    const { id } = await duels.createMatch('kanjiDuel', a, b, deck);
    await expect(duels.acceptMatch(id, c)).rejects.toThrow('invited player');
    const state = await duels.acceptMatch(id, b);
    expect(state.status).toBe('live');
    await expect(duels.acceptMatch(id, b)).rejects.toThrow();
  });

  it('exactly one of two concurrent accepts wins the transition', async () => {
    const [a, b] = [uid('a'), uid('b')];
    const { id } = await duels.createMatch('kanjiDuel', a, b, deck);
    const results = await Promise.allSettled([duels.acceptMatch(id, b), duels.acceptMatch(id, b)]);
    expect(results.filter((r) => r.status === 'fulfilled').length).toBe(1);
  });
});

describe('duels: forfeit and authorization', () => {
  it('awards the win to the opponent on forfeit', async () => {
    const [a, b] = [uid('a'), uid('b')];
    const { id } = await duels.createMatch('kanjiDuel', a, b, deck);
    await duels.acceptMatch(id, b);
    const state = await duels.forfeitMatch(id, a);
    expect(state.status).toBe('finished');
    expect(state.result).toEqual({ winner: 'them', reason: 'forfeit' });
  });

  it('refuses answers and forfeits from outsiders', async () => {
    const [a, b, evil] = [uid('a'), uid('b'), uid('evil')];
    const { id } = await duels.createMatch('kanjiDuel', a, b, deck);
    await duels.acceptMatch(id, b);
    await expect(duels.submitAnswer(id, evil, 0, true, 100)).rejects.toThrow('Unauthorized');
    await expect(duels.forfeitMatch(id, evil)).rejects.toThrow('Unauthorized');
  });

  it('records one submission per player per round', async () => {
    const [a, b] = [uid('a'), uid('b')];
    const { id } = await duels.createMatch('kanjiDuel', a, b, deck);
    await duels.acceptMatch(id, b);
    await duels.submitAnswer(id, a, 0, true, 300);
    await duels.submitAnswer(id, a, 0, false, 10);
    const sub = await getValkey().hgetall(`manabu:match:${id}:sub:0`);
    expect(JSON.parse(sub[a]).correct).toBe(true);
  });
});

describe('duels: shiritori rules', () => {
  const live = async () => {
    const [a, b] = [uid('a'), uid('b')];
    const { id } = await duels.createMatch('shiritori', a, b, []);
    await duels.acceptMatch(id, b);
    return { id, a, b };
  };

  it('enforces turn order and rejects repeated words', async () => {
    const { id, a, b } = await live();
    await expect(duels.submitShiritoriMove(id, b, 'ねこ')).rejects.toThrow('Not your turn');
    await duels.submitShiritoriMove(id, a, 'ごりら');
    await expect(duels.submitShiritoriMove(id, b, 'ごりら')).rejects.toThrow('already been used');
  });

  it('ends the match when a word ends with ん (the mover loses)', async () => {
    const { id, a } = await live();
    const state = await duels.submitShiritoriMove(id, a, 'ごはん');
    expect(state.status).toBe('finished');
    expect(state.result?.winner).toBe('them');
    expect(state.result?.reason).toBe('ended_with_n');
  });
});

describe('duels: matchmaking', () => {
  beforeEach(async () => {
    await getValkey().del('manabu:matchmaking:karuta');
  });

  it('queues the first player and pairs the second with them', async () => {
    const [p1, p2] = [uid('p1'), uid('p2')];
    const first = await duels.matchOrQueue('karuta', p1, deck);
    expect(first.matched).toBe(false);
    const second = await duels.matchOrQueue('karuta', p2, deck);
    expect(second.matched).toBe(true);
    const again = await duels.matchOrQueue('karuta', p1, deck);
    expect(again).toEqual({ id: second.id, matched: true });
  });

  it('never pairs a player with themselves and lets them cancel', async () => {
    const p = uid('solo');
    await duels.matchOrQueue('karuta', p, deck);
    expect((await duels.matchOrQueue('karuta', p, deck)).matched).toBe(false);
    await duels.cancelMatchmaking('karuta', p);
    expect(await getValkey().lrange('manabu:matchmaking:karuta', 0, -1)).toEqual([]);
  });

  it('matches only one of two simultaneous joiners with a waiting player', async () => {
    const [w, x, y] = [uid('w'), uid('x'), uid('y')];
    await duels.matchOrQueue('karuta', w, deck);
    const [rx, ry] = await Promise.all([
      duels.matchOrQueue('karuta', x, deck),
      duels.matchOrQueue('karuta', y, deck),
    ]);
    expect([rx.matched, ry.matched].filter(Boolean).length).toBe(1);
  });
});

describe('duels: deck validation', () => {
  it('rejects question games without a deck instead of failing silently', async () => {
    const [a, b] = [uid('a'), uid('b')];
    await expect(duels.createMatch('kanjiDuel', a, b, undefined)).rejects.toThrow(duels.DuelDeckError);
    await expect(duels.createMatch('karuta', a, b, [])).rejects.toThrow(duels.DuelDeckError);
    await expect(duels.matchOrQueue('kanjiDuel', a, undefined)).rejects.toThrow(duels.DuelDeckError);
  });

  it('defaults shiritori to a seed word and accepts a karuta reading queue', async () => {
    const [a, b] = [uid('a'), uid('b')];
    const shiritori = await duels.createMatch('shiritori', a, b, undefined);
    const raw = await getValkey().hgetall(`manabu:match:${shiritori.id}`);
    expect(JSON.parse(raw.words)[0].word).toBe('りんご');

    const karuta = await duels.createMatch('karuta', a, b, {
      matCards: [{ id: 'c' }],
      readingQueue: [{ id: 'c' }, { id: 'd' }, { id: 'e' }],
    });
    const karutaRaw = await getValkey().hgetall(`manabu:match:${karuta.id}`);
    expect(karutaRaw.total).toBe('3');
  });
});

describe('duels: matchmaking robustness', () => {
  beforeEach(async () => {
    await getValkey().del('manabu:matchmaking:kanjiDuel');
  });

  it('pairs two players who both send a deck, and never loses the queued one', async () => {
    const [p1, p2] = [uid('p1'), uid('p2')];
    expect((await duels.matchOrQueue('kanjiDuel', p1, deck)).matched).toBe(false);
    const paired = await duels.matchOrQueue('kanjiDuel', p2, deck);
    expect(paired.matched).toBe(true);
    expect((await duels.matchOrQueue('kanjiDuel', p1, deck)).id).toBe(paired.id);
  });

  it('skips ghost queue entries older than 20 seconds', async () => {
    const ghost = uid('ghost');
    await getValkey().rpush(
      'manabu:matchmaking:kanjiDuel',
      JSON.stringify({ uid: ghost, deck, time: Date.now() - duels.QUEUE_ENTRY_MAX_AGE_MS - 1000 })
    );
    const live = uid('live');
    const result = await duels.matchOrQueue('kanjiDuel', live, deck);
    expect(result.matched).toBe(false);
    const queue = await getValkey().lrange('manabu:matchmaking:kanjiDuel', 0, -1);
    expect(queue.map((item) => JSON.parse(item).uid)).toEqual([live]);
  });

  it('uses the joiner deck when the waiting entry carries a broken deck', async () => {
    const [waiter, joiner] = [uid('w'), uid('j')];
    await getValkey().rpush(
      'manabu:matchmaking:kanjiDuel',
      JSON.stringify({ uid: waiter, deck: null, time: Date.now() })
    );
    const result = await duels.matchOrQueue('kanjiDuel', joiner, deck);
    expect(result.matched).toBe(true);
  });
});

describe('duel client: challenge request body', () => {
  it('sends the friend code as toUid, which the API schema requires', async () => {
    const { buildCreateDuelBody } = await import('../repositories/duelClient');
    expect(buildCreateDuelBody(' K7MQ2XRD ', 'karuta', deck)).toEqual({
      toUid: 'K7MQ2XRD',
      game: 'karuta',
      deck,
    });
  });
});

describe('duels: server-side trust', () => {
  const kanjiDeck = [
    { correctIndex: 2, options: ['a', 'b', 'c', 'd'] },
    { correctIndex: 0, options: ['a', 'b', 'c', 'd'] },
  ];

  const liveKanji = async () => {
    const [a, b] = [uid('a'), uid('b')];
    const { id } = await duels.createMatch('kanjiDuel', a, b, kanjiDeck);
    await duels.acceptMatch(id, b);
    return { id, a, b };
  };

  const storedSubmission = async (id: string, uidValue: string, round = 0) => {
    const subs = await getValkey().hgetall(`manabu:match:${id}:sub:${round}`);
    return JSON.parse(subs[uidValue]);
  };

  it('scores a chosen option against the stored deck and ignores the claimed correct flag', async () => {
    const { id, a, b } = await liveKanji();
    await duels.submitAnswer(id, a, 0, true, 0, 1); // claims correct, picked wrong option
    await duels.submitAnswer(id, b, 0, false, 0, 2); // claims wrong, picked right option
    expect((await storedSubmission(id, a)).correct).toBe(false);
    expect((await storedSubmission(id, b)).correct).toBe(true);
  });

  it('ignores a forged reactionMs and measures from the round start instead', async () => {
    const { id, a } = await liveKanji();
    await duels.submitAnswer(id, a, 0, true, 0, 2);
    const submission = await storedSubmission(id, a);
    expect(submission.correct).toBe(true);
    expect(submission.reactionMs).toBeGreaterThanOrEqual(0);
    expect(submission.reactionMs).toBeLessThan(2000);
    const forged = await liveKanji();
    await duels.submitAnswer(forged.id, forged.a, 0, true, 5, 2);
    expect((await storedSubmission(forged.id, forged.a)).reactionMs).not.toBe(5);
  });

  it('scores karuta slaps by card id from the reading queue', async () => {
    const [a, b] = [uid('a'), uid('b')];
    const { id } = await duels.createMatch('karuta', a, b, {
      matCards: [{ id: 'x' }, { id: 'y' }],
      readingQueue: [{ id: 'y' }, { id: 'x' }],
    });
    await duels.acceptMatch(id, b);
    await duels.submitAnswer(id, a, 0, true, 0, 'x');
    await duels.submitAnswer(id, b, 0, false, 0, 'y');
    expect((await storedSubmission(id, a)).correct).toBe(false);
    expect((await storedSubmission(id, b)).correct).toBe(true);
  });
});

describe('duels: shiritori chain validation', () => {
  const live = async () => {
    const [a, b] = [uid('a'), uid('b')];
    const { id } = await duels.createMatch('shiritori', a, b, undefined);
    await duels.acceptMatch(id, b);
    return { id, a, b };
  };

  it('rejects a word that does not continue the chain', async () => {
    const { id, a } = await live(); // seed word りんご, so the first word must start with ご
    await expect(duels.submitShiritoriMove(id, a, 'バナナ')).rejects.toThrow('must start with');
  });

  it('accepts a continuing word, katakana included, and enforces the next link', async () => {
    const { id, a, b } = await live();
    await duels.submitShiritoriMove(id, a, 'ゴリラ');
    await expect(duels.submitShiritoriMove(id, b, 'ごま')).rejects.toThrow('must start with');
    const state = await duels.submitShiritoriMove(id, b, 'らくだ');
    expect(state.turn).toBe('them');
  });

  it('uses the kana hint for kanji words but only when it is pure hiragana', async () => {
    const { id, a } = await live();
    await expect(duels.submitShiritoriMove(id, a, '五目', 'abc')).rejects.toThrow('reading');
    const state = await duels.submitShiritoriMove(id, a, '五目', 'ごもく');
    expect(state.status).toBe('live');
  });
});
