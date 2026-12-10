import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';
import { SOUND_IDENTITY_COUNT, assignSoundId } from '../src/core/soundIdentity.js';
import { createCoingeckoProvider } from '../src/providers/coingecko.js';
import { createCoingeckoMarket } from '../src/providers/coingeckoMarket.js';
import { createUnavailableStore } from '../src/storage/unavailableStore.js';
import { encodeBase58 } from '../src/core/base58.js';
import { createFakeFetch, jsonResponse } from './helpers/fakeFetch.js';
import { createTestApp, signIn } from './helpers/testApp.js';
import { createTestWallet } from './helpers/wallets.js';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const WIF = 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm';

function mintNumber(n) {
  const bytes = new Uint8Array(32).fill(7);
  bytes[0] = n + 1;
  return encodeBase58(bytes);
}

function handler(url) {
  if (url.includes('/tokens/multi/')) {
    return jsonResponse({
      data: [{ attributes: { address: BONK, name: 'Bonk', symbol: 'Bonk' } }],
    });
  }
  if (url.includes('/token_price/')) {
    return jsonResponse({
      data: {
        attributes: {
          token_prices: { [BONK]: '0.00002' },
          h24_price_change_percentage: { [BONK]: '4.5' },
        },
      },
    });
  }
  if (url.includes('/trending_pools')) {
    return jsonResponse({
      data: [
        {
          attributes: {
            base_token_price_usd: '0.5',
            price_change_percentage: { m5: '1', h1: '12.5', h24: '900' },
            volume_usd: { h24: '4000000' },
            pool_created_at: '2026-12-09T12:00:00Z',
          },
          relationships: { base_token: { data: { id: `solana_${WIF}` } } },
        },
        {
          attributes: { base_token_price_usd: '0.6', price_change_percentage: {}, volume_usd: {} },
          relationships: { base_token: { data: { id: `solana_${WIF}` } } },
        },
      ],
      included: [
        {
          id: `solana_${WIF}`,
          type: 'token',
          attributes: { address: WIF, symbol: '$WIF', name: 'dogwifhat' },
        },
      ],
    });
  }
  return jsonResponse({}, 404);
}

function setup(options = {}) {
  const fake = createFakeFetch(handler);
  const config = loadConfig({ COINGECKO_API_KEY: 'k' }).coingecko;
  const coingecko = createCoingeckoProvider({ config, fetchImpl: fake.fetchImpl });
  const market = createCoingeckoMarket({ config, fetchImpl: fake.fetchImpl });
  return { ...createTestApp({ coingecko, market, ...options }), calls: fake.calls };
}

describe('/v1/me/watchlist', () => {
  it('needs a session', async () => {
    const { app } = setup();
    expect((await request(app).get('/v1/me/watchlist')).body.code).toBe('not_signed_in');
    expect((await request(app).post('/v1/me/watchlist').send({ mint: BONK })).body.code).toBe(
      'not_signed_in',
    );
  });

  it('adds a token once with its name and a sound identity, then removes it', async () => {
    const { app } = setup();
    const agent = request.agent(app);
    await signIn(agent, createTestWallet());
    await agent.post('/v1/me/watchlist').send({ mint: BONK });
    const again = await agent.post('/v1/me/watchlist').send({ mint: BONK });
    expect(again.body.items).toEqual([
      expect.objectContaining({ mint: BONK, symbol: 'Bonk', name: 'Bonk', soundId: 0 }),
    ]);
    const removed = await agent.delete(`/v1/me/watchlist?mint=${BONK}`);
    expect(removed.body.items).toEqual([]);
  });

  it('gives every watched token of a user a distinct sound and caps the list', async () => {
    const { app } = setup();
    const agent = request.agent(app);
    await signIn(agent, createTestWallet());
    for (let i = 0; i < SOUND_IDENTITY_COUNT; i += 1) {
      await agent.post('/v1/me/watchlist').send({ mint: mintNumber(i) });
    }
    const list = (await agent.get('/v1/me/watchlist')).body.items;
    expect(new Set(list.map((i) => i.soundId)).size).toBe(SOUND_IDENTITY_COUNT);
    const over = await agent.post('/v1/me/watchlist').send({ mint: BONK });
    expect(over.status).toBe(400);
  });

  it('reuses a freed sound identity', () => {
    expect(assignSoundId([0, 1, 3])).toBe(2);
    expect(assignSoundId([])).toBe(0);
    expect(assignSoundId(Array.from({ length: SOUND_IDENTITY_COUNT }, (_, i) => i))).toBeNull();
  });

  it('rejects an invalid mint', async () => {
    const { app } = setup();
    const agent = request.agent(app);
    await signIn(agent, createTestWallet());
    expect((await agent.post('/v1/me/watchlist').send({ mint: 'nope' })).body.code).toBe(
      'unknown_token',
    );
  });

  it('keeps watchlists per user, ignoring any wallet in the request (INV-10)', async () => {
    const { app } = setup();
    const alice = createTestWallet();
    const bob = createTestWallet();
    const aliceAgent = request.agent(app);
    const bobAgent = request.agent(app);
    await signIn(aliceAgent, alice);
    await signIn(bobAgent, bob);
    await aliceAgent
      .post(`/v1/me/watchlist?wallet=${bob.address}`)
      .send({ mint: BONK, wallet: bob.address });
    await bobAgent.post('/v1/me/watchlist').send({ mint: WIF });
    expect((await aliceAgent.get('/v1/me/watchlist')).body.items.map((i) => i.mint)).toEqual([
      BONK,
    ]);
    expect((await bobAgent.get('/v1/me/watchlist')).body.items.map((i) => i.mint)).toEqual([WIF]);
    await aliceAgent.delete(`/v1/me/watchlist?mint=${WIF}&wallet=${bob.address}`);
    expect((await bobAgent.get('/v1/me/watchlist')).body.items.map((i) => i.mint)).toEqual([WIF]);
  });

  it('reports storage_unavailable when the database is down', async () => {
    const { app } = setup({ store: createUnavailableStore() });
    const res = await request(app).get('/v1/me/watchlist').set('Cookie', 'earshot_session=x');
    expect(res.status).toBe(503);
    expect(res.body.code).toBe('storage_unavailable');
  });
});

describe('/v1/prices', () => {
  it('returns prices for up to 30 mints, null when CoinGecko has none', async () => {
    const { app } = setup();
    const res = await request(app).get(`/v1/prices?mints=${BONK},${WIF}`);
    expect(res.body.prices[BONK]).toEqual({ priceUsd: 0.00002, change24hPct: 4.5 });
    expect(res.body.prices[WIF]).toEqual({ priceUsd: null, change24hPct: null });
  });

  it('batches all users onto one cached CoinGecko call', async () => {
    const { app, calls } = setup();
    await request(app).get(`/v1/prices?mints=${BONK}`);
    await request(app).get(`/v1/prices?mints=${BONK}`);
    expect(calls.filter((c) => c.url.includes('/token_price/'))).toHaveLength(1);
  });

  it('rejects bad input', async () => {
    const { app } = setup();
    expect((await request(app).get('/v1/prices')).status).toBe(404);
    expect((await request(app).get('/v1/prices?mints=abc')).body.code).toBe('unknown_token');
    const many = Array.from({ length: 31 }, (_, i) => mintNumber(i)).join(',');
    expect((await request(app).get(`/v1/prices?mints=${many}`)).body.code).toBe('unknown_token');
  });
});

describe('/v1/market/movers', () => {
  it('returns trending Solana tokens once each, with their moves', async () => {
    const { app } = setup();
    const res = await request(app).get('/v1/market/movers');
    expect(res.body.movers).toEqual([
      {
        mint: WIF,
        symbol: '$WIF',
        name: 'dogwifhat',
        imageUrl: null,
        priceUsd: 0.5,
        change: { m5: 1, h1: 12.5, h24: 900 },
        volume24hUsd: 4000000,
        poolCreatedAt: '2026-12-09T12:00:00Z',
      },
    ]);
  });
});
