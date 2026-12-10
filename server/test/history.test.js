import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createSwapService } from '../src/services/swapService.js';
import { createUnavailableStore } from '../src/storage/unavailableStore.js';
import { createMemoryStore } from './helpers/memoryStore.js';
import {
  ONE_SOL,
  USDC,
  WSOL,
  fakeCoingecko,
  fakeJupiter,
  fakeSolana,
  transactionBase64,
} from './helpers/swapFakes.js';
import { createTestApp, signIn } from './helpers/testApp.js';
import { createTestWallet } from './helpers/wallets.js';

const NOW = 1_800_000_000_000;
const HOUR_MS = 60 * 60 * 1000;
const range = (fromMs, toMs) => ({
  from: new Date(fromMs).toISOString(),
  to: new Date(toMs).toISOString(),
});

function setup({ swapStore } = {}) {
  const store = createMemoryStore();
  const clock = { now: NOW };
  const swapService = createSwapService({
    solana: fakeSolana(),
    coingecko: fakeCoingecko(),
    jupiter: fakeJupiter(),
    store: swapStore ?? store,
    now: () => clock.now,
  });
  const { app } = createTestApp({ store, swapService, clock });
  return { app, store };
}

async function swapAs(app, wallet) {
  const agent = request.agent(app);
  await signIn(agent, wallet);
  await agent
    .post('/v1/swap/quote')
    .send({ mintIn: WSOL, mintOut: USDC, amountIn: (ONE_SOL / 10n).toString() });
  const landed = await agent
    .post('/v1/swap/execute')
    .send({ requestId: 'req-1', signedTransaction: transactionBase64({ signature: 7 }) });
  return { agent, landed };
}

describe('F12 swap history (/v1/me/swaps)', () => {
  it('needs a session', async () => {
    const { app } = setup();
    const res = await request(app)
      .get('/v1/me/swaps')
      .query(range(NOW - HOUR_MS, NOW + HOUR_MS));
    expect(res.status).toBe(401);
  });

  it('records a landed swap and returns it to its owner only (INV-10)', async () => {
    const { app } = setup();
    const { agent, landed } = await swapAs(app, createTestWallet());
    expect(landed.body).toMatchObject({ status: 'success', historySaved: true });
    const mine = await agent.get('/v1/me/swaps').query(range(NOW - HOUR_MS, NOW + HOUR_MS));
    expect(mine.body.swaps).toHaveLength(1);
    expect(mine.body.swaps[0]).toMatchObject({
      signature: 'sig123',
      mintIn: WSOL,
      mintOut: USDC,
      amountOut: '15000000',
      at: new Date(NOW).toISOString(),
    });
    expect(mine.body.swaps[0].wallet).toBeUndefined();

    const other = request.agent(app);
    await signIn(other, createTestWallet());
    const theirs = await other
      .get('/v1/me/swaps')
      .query({ ...range(NOW - HOUR_MS, NOW + HOUR_MS), wallet: 'x' });
    expect(theirs.body.swaps).toEqual([]);
  });

  it('only returns swaps inside the asked range', async () => {
    const { app } = setup();
    const { agent } = await swapAs(app, createTestWallet());
    const later = await agent.get('/v1/me/swaps').query(range(NOW + 1, NOW + HOUR_MS));
    expect(later.body.swaps).toEqual([]);
  });

  it('refuses a missing, reversed or too long range', async () => {
    const { app } = setup();
    const agent = request.agent(app);
    await signIn(agent, createTestWallet());
    for (const query of [{}, range(NOW, NOW - HOUR_MS), range(NOW - 40 * 24 * HOUR_MS, NOW)]) {
      const res = await agent.get('/v1/me/swaps').query(query);
      expect(res.body.code).toBe('command_not_understood');
    }
  });

  it('still reports the landed swap when history cannot be saved', async () => {
    const { app } = setup({ swapStore: createUnavailableStore() });
    const { landed } = await swapAs(app, createTestWallet());
    expect(landed.body).toMatchObject({
      status: 'success',
      signature: 'sig123',
      historySaved: false,
    });
  });
});
