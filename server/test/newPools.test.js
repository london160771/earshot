import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';
import { createCoingeckoProvider } from '../src/providers/coingecko.js';
import { createCoingeckoMarket } from '../src/providers/coingeckoMarket.js';
import { createFakeFetch, jsonResponse } from './helpers/fakeFetch.js';
import { createTestApp } from './helpers/testApp.js';

const BASE = '2LZX1tFB2eiUA791PyKD2f6EyesidgveWzhfXoqGpump';
const SOL = 'So11111111111111111111111111111111111111112';
const BODY = {
  data: [
    {
      attributes: {
        address: 'AGjdsGni99GCkTJ8McHeZEV8cYzStSzi7g56g9XquegN',
        name: 'CTO / SOL',
        pool_created_at: '2026-12-10T17:58:32Z',
        reserve_in_usd: '1317.84554962856',
      },
      relationships: {
        base_token: { data: { id: `solana_${BASE}` } },
        quote_token: { data: { id: `solana_${SOL}` } },
        dex: { data: { id: 'pump-fun' } },
      },
    },
    {
      attributes: { address: 'x', pool_created_at: '2026-12-10T17:58:00Z' },
      relationships: { base_token: { data: { id: 'solana_missing' } } },
    },
  ],
  included: [
    {
      id: `solana_${BASE}`,
      type: 'token',
      attributes: { address: BASE, name: 'Covid Take Over-Perijove', symbol: 'CTO' },
    },
    { id: `solana_${SOL}`, type: 'token', attributes: { address: SOL, symbol: 'SOL' } },
  ],
};

function setup(status = 200) {
  const fake = createFakeFetch((url) =>
    url.includes('/new_pools') ? jsonResponse(BODY, status) : jsonResponse({}, 404),
  );
  const config = loadConfig({ COINGECKO_API_KEY: 'k' }).coingecko;
  const market = createCoingeckoMarket({ config, fetchImpl: fake.fetchImpl });
  const coingecko = createCoingeckoProvider({ config, fetchImpl: fake.fetchImpl });
  return { ...createTestApp({ market, coingecko }), calls: fake.calls };
}

describe('F13 /v1/market/new-pools', () => {
  it('returns new Solana pools with name, liquidity and age, from one shared cached call', async () => {
    const { app, calls } = setup();
    const res = await request(app).get('/v1/market/new-pools');
    expect(res.body.pools).toEqual([
      {
        pool: 'AGjdsGni99GCkTJ8McHeZEV8cYzStSzi7g56g9XquegN',
        mint: BASE,
        symbol: 'CTO',
        name: 'Covid Take Over-Perijove',
        imageUrl: null,
        quoteSymbol: 'SOL',
        liquidityUsd: 1317.84554962856,
        createdAt: '2026-12-10T17:58:32Z',
        dex: 'pump-fun',
      },
    ]);
    await request(app).get('/v1/market/new-pools');
    expect(calls.filter((c) => c.url.includes('/new_pools'))).toHaveLength(1);
    expect(calls[0].url).toContain(
      '/onchain/networks/solana/new_pools?include=base_token,quote_token',
    );
  });

  it('fails closed when CoinGecko fails', async () => {
    const { app } = setup(500);
    const res = await request(app).get('/v1/market/new-pools');
    expect(res.body.code).toBe('provider_unavailable');
  });
});
