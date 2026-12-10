import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { computeStreak, isValidDay, lastBriefBefore } from '../src/core/streak.js';
import { createUnavailableStore } from '../src/storage/unavailableStore.js';
import { createTestApp, signIn } from './helpers/testApp.js';
import { createTestWallet } from './helpers/wallets.js';

const NOW = Date.parse('2026-12-10T08:00:00Z');

describe('streak logic', () => {
  it('counts consecutive days ending today or yesterday', () => {
    expect(
      computeStreak(['2026-12-10', '2026-12-09', '2026-12-08', '2026-12-06'], '2026-12-10'),
    ).toEqual({ days: 3, playedToday: true });
    expect(computeStreak(['2026-12-09', '2026-12-08'], '2026-12-10')).toEqual({
      days: 2,
      playedToday: false,
    });
    expect(computeStreak(['2026-12-07'], '2026-12-10')).toEqual({ days: 0, playedToday: false });
    expect(computeStreak([], '2026-12-10')).toEqual({ days: 0, playedToday: false });
    expect(computeStreak(['2026-12-31', '2027-01-01'], '2027-01-01').days).toBe(2);
  });

  it('accepts only a real date within a day of the server clock', () => {
    expect(isValidDay('2026-12-10', NOW)).toBe(true);
    expect(isValidDay('2026-12-11', NOW)).toBe(true);
    expect(isValidDay('2026-12-12', NOW)).toBe(false);
    expect(isValidDay('2026-13-01', NOW)).toBe(false);
    expect(isValidDay('10/12/2026', NOW)).toBe(false);
  });

  it('finds the last brief before today', () => {
    const briefs = [{ date: '2026-12-10' }, { date: '2026-12-08', totalUsd: 5 }];
    expect(lastBriefBefore(briefs, '2026-12-10')).toEqual({ date: '2026-12-08', totalUsd: 5 });
  });
});

describe('/v1/me/brief', () => {
  function setup(total = 100) {
    const clock = { now: NOW };
    const walletService = { readWallet: async () => ({ pricing: 'ok', totalUsd: total }) };
    const ctx = createTestApp({ walletService, clock });
    return { ...ctx, agent: request.agent(ctx.app) };
  }

  it('needs a session', async () => {
    const { app } = setup();
    const res = await request(app).get('/v1/me/brief?date=2026-12-10');
    expect(res.body.code).toBe('not_signed_in');
  });

  it('increments the streak once per day and remembers the last total', async () => {
    const { agent, clock, store } = setup();
    await signIn(agent, createTestWallet());
    const first = await agent.post('/v1/me/brief').send({ date: '2026-12-10' });
    expect(first.body).toMatchObject({ streak: { days: 1, playedToday: true }, lastBrief: null });
    const again = await agent.post('/v1/me/brief').send({ date: '2026-12-10' });
    expect(again.body.streak.days).toBe(1);
    expect(store.data.briefs).toHaveLength(1);

    clock.now += 24 * 60 * 60 * 1000;
    const before = await agent.get('/v1/me/brief?date=2026-12-11');
    expect(before.body).toMatchObject({
      streak: { days: 1, playedToday: false },
      lastBrief: { date: '2026-12-10', totalUsd: 100 },
    });
    const next = await agent.post('/v1/me/brief').send({ date: '2026-12-11' });
    expect(next.body).toMatchObject({
      streak: { days: 2, playedToday: true },
      lastBrief: { date: '2026-12-10', totalUsd: 100 },
    });
  });

  it('keeps streaks per user (INV-10) and rejects a date far from today', async () => {
    const { app, agent } = setup();
    await signIn(agent, createTestWallet());
    await agent.post('/v1/me/brief').send({ date: '2026-12-10' });
    const other = request.agent(app);
    await signIn(other, createTestWallet());
    const theirs = await other.get('/v1/me/brief?date=2026-12-10');
    expect(theirs.body.streak.days).toBe(0);
    const future = await agent.post('/v1/me/brief').send({ date: '2027-01-01' });
    expect(future.body.code).toBe('command_not_understood');
  });

  it('reports storage_unavailable when the database is down', async () => {
    const { app } = createTestApp({ store: createUnavailableStore() });
    const res = await request(app)
      .get('/v1/me/brief?date=2026-12-10')
      .set('Cookie', 'earshot_session=abc');
    expect(res.body.code).toBe('storage_unavailable');
  });
});
