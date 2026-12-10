import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';
import { matchSymbol, resolveCandidates } from '../src/core/tokenMatch.js';
import { createCoingeckoProvider } from '../src/providers/coingecko.js';
import { createCoingeckoMarket } from '../src/providers/coingeckoMarket.js';
import { createFakeFetch, jsonResponse } from './helpers/fakeFetch.js';
import { createTestApp } from './helpers/testApp.js';

const MINT = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const OTHER = 'DNm9EGAXRHiWL4J1e4xm11s4cTXm2NZwXZHMNcBwtZGv';
const POOL = 'PoolAddr1111111111111111111111111111111111';
const LIST = [
  [3000, 1.2, 1.3, 1.1, 1.25, 10],
  [1000, 1.0, 1.1, 0.9, 1.05, 10],
  [2000, 1.05, 1.2, 1.0, 1.2, 10],
];

function ohlcvBody(list = LIST) {
  return { data: { attributes: { ohlcv_list: list } } };
}

function setup({ tier = 'demo', handler } = {}) {
  const fake = createFakeFetch(
    handler ??
      ((url) => {
        if (url.includes(`/tokens/${MINT}/pools`))
          return jsonResponse({ data: [{ attributes: { address: POOL } }] });
        if (url.includes(`/pools/${POOL}/ohlcv/`)) return jsonResponse(ohlcvBody());
        if (url.includes(`/tokens/${MINT}/ohlcv/`)) return jsonResponse({}, 401);
        return jsonResponse({}, 404);
      }),
  );
  const config = loadConfig({ COINGECKO_API_KEY: 'k', COINGECKO_API_TIER: tier }).coingecko;
  const market = createCoingeckoMarket({ config, fetchImpl: fake.fetchImpl });
  const coingecko = createCoingeckoProvider({ config, fetchImpl: fake.fetchImpl });
  const { app } = createTestApp({ market, coingecko });
  return { app, calls: fake.calls };
}

describe('GET /v1/chart/:mint', () => {
  it('returns ascending OHLCV points from the top pool on the demo tier', async () => {
    const { app, calls } = setup();
    const res = await request(app).get(`/v1/chart/${MINT}?range=week`);
    expect(res.status).toBe(200);
    expect(res.body.source).toBe('pool');
    expect(res.body.points.map((p) => p.t)).toEqual([1000, 2000, 3000]);
    expect(res.body.points[0]).toEqual({ t: 1000, o: 1.0, h: 1.1, l: 0.9, c: 1.05 });
    const ohlcvCall = calls.find((c) => c.url.includes('/ohlcv/'));
    expect(ohlcvCall.url).toContain('/ohlcv/hour?aggregate=4&limit=42');
    expect(ohlcvCall.url).toContain(`token=${MINT}`);
  });

  it('uses token OHLCV on the pro tier and falls back to the pool when refused', async () => {
    const { app, calls } = setup({ tier: 'pro' });
    const res = await request(app).get(`/v1/chart/${MINT}?range=day`);
    expect(res.body.source).toBe('pool');
    expect(calls[0].url).toContain(`/tokens/${MINT}/ohlcv/hour?aggregate=1&limit=24`);
  });

  it('uses token OHLCV on the pro tier when it works', async () => {
    const { app } = setup({
      tier: 'pro',
      handler: (url) =>
        url.includes(`/tokens/${MINT}/ohlcv/day`)
          ? jsonResponse(ohlcvBody())
          : jsonResponse({}, 500),
    });
    const res = await request(app).get(`/v1/chart/${MINT}?range=month`);
    expect(res.body.source).toBe('token');
  });

  it('caches charts for all users', async () => {
    const { app, calls } = setup();
    await request(app).get(`/v1/chart/${MINT}?range=week`);
    await request(app).get(`/v1/chart/${MINT}?range=week`);
    expect(calls.filter((c) => c.url.includes('/ohlcv/'))).toHaveLength(1);
  });

  it('returns chart_unavailable when there is no data', async () => {
    const { app } = setup({
      handler: (url) =>
        url.includes('/pools?')
          ? jsonResponse({ data: [{ attributes: { address: POOL } }] })
          : jsonResponse(ohlcvBody([])),
    });
    const res = await request(app).get(`/v1/chart/${MINT}?range=week`);
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('chart_unavailable');
  });

  it('returns chart_unavailable when the token has no pool', async () => {
    const { app } = setup({ handler: () => jsonResponse({ data: [] }) });
    expect((await request(app).get(`/v1/chart/${MINT}`)).body.code).toBe('chart_unavailable');
  });

  it('rejects an unknown range and an invalid mint', async () => {
    const { app } = setup();
    expect((await request(app).get(`/v1/chart/${MINT}?range=year`)).body.code).toBe(
      'chart_unavailable',
    );
    expect((await request(app).get('/v1/chart/notamint')).body.code).toBe('unknown_token');
  });

  it('returns provider_unavailable when CoinGecko fails', async () => {
    const { app } = setup({ handler: () => jsonResponse({}, 429) });
    const res = await request(app).get(`/v1/chart/${MINT}`);
    expect(res.status).toBe(503);
    expect(res.body.code).toBe('provider_unavailable');
  });
});

function searchBody(tokens) {
  return {
    data: tokens.map((t, i) => ({
      attributes: { reserve_in_usd: String(t.reserve) },
      relationships: {
        base_token: { data: { id: `solana_${t.mint}` } },
        quote_token: { data: { id: `solana_quote${i}` } },
      },
    })),
    included: tokens.map((t) => ({
      id: `solana_${t.mint}`,
      type: 'token',
      attributes: {
        address: t.mint,
        symbol: t.symbol,
        name: t.name,
        coingecko_coin_id: t.listed ? 'id' : null,
      },
    })),
  };
}

describe('GET /v1/tokens/search', () => {
  it('resolves a dominant listed token', async () => {
    const { app } = setup({
      handler: () =>
        jsonResponse(
          searchBody([
            { mint: MINT, symbol: 'Bonk', name: 'Bonk', listed: true, reserve: 600000 },
            { mint: OTHER, symbol: 'BONK', name: 'bonkcoin', listed: false, reserve: 12000 },
          ]),
        ),
    });
    const res = await request(app).get('/v1/tokens/search?q=BONK');
    expect(res.body.status).toBe('one');
    expect(res.body.token.mint).toBe(MINT);
    expect(res.body.candidates).toHaveLength(2);
  });

  it('asks when two listed tokens share a symbol (INV-9)', async () => {
    const { app } = setup({
      handler: () =>
        jsonResponse(
          searchBody([
            { mint: MINT, symbol: 'CAT', name: 'Cat one', listed: true, reserve: 50000 },
            { mint: OTHER, symbol: 'CAT', name: 'Cat two', listed: true, reserve: 40000 },
          ]),
        ),
    });
    const res = await request(app).get('/v1/tokens/search?q=cat');
    expect(res.body.status).toBe('many');
    expect(res.body.token).toBeNull();
    expect(res.body.candidates.map((c) => c.name)).toEqual(['Cat one', 'Cat two']);
  });

  it('finds a token by mint address', async () => {
    const { app } = setup({
      handler: () =>
        jsonResponse({ data: [{ attributes: { address: MINT, name: 'Bonk', symbol: 'Bonk' } }] }),
    });
    const res = await request(app).get(`/v1/tokens/search?q=${MINT}`);
    expect(res.body).toMatchObject({ status: 'one', token: { mint: MINT, symbol: 'Bonk' } });
  });

  it('returns unknown_token when nothing matches', async () => {
    const { app } = setup({ handler: () => jsonResponse(searchBody([])) });
    const res = await request(app).get('/v1/tokens/search?q=nothing');
    expect(res.body.code).toBe('unknown_token');
    expect((await request(app).get('/v1/tokens/search?q=')).body.code).toBe('unknown_token');
  });
});

describe('token matching rules', () => {
  const t = (symbol, listed, liquidityUsd) => ({
    symbol,
    listed,
    liquidityUsd,
    mint: symbol + liquidityUsd,
  });

  it('matches symbols ignoring case and $', () => {
    expect(matchSymbol([t('$WIF', true, 1), t('WIFE', true, 1)], 'wif')).toHaveLength(1);
  });

  it('picks the only candidate, the only listed one, or a 100x dominant one; otherwise asks', () => {
    expect(resolveCandidates([t('A', false, 1)]).status).toBe('one');
    expect(resolveCandidates([t('A', true, 1), t('A', false, 50)].sort(() => 0)).status).toBe(
      'one',
    );
    expect(resolveCandidates([t('A', false, 1000), t('A', false, 10)]).status).toBe('one');
    expect(resolveCandidates([t('A', false, 1000), t('A', false, 11)]).status).toBe('many');
    expect(resolveCandidates([]).status).toBe('none');
  });

  it('never trusts liquidity alone for trades (INV-9 strict)', () => {
    const strict = { strict: true };
    expect(resolveCandidates([t('A', false, 1000), t('A', false, 10)], strict).status).toBe('many');
    expect(resolveCandidates([t('A', true, 1), t('A', false, 50)], strict).status).toBe('one');
    expect(resolveCandidates([t('A', true, 900), t('A', true, 1)], strict).status).toBe('many');
  });
});
