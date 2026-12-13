import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';
import { usMarketOpen } from '../src/core/marketHours.js';
import {
  RWA_RISKS,
  assetRisks,
  gapNeedsWarning,
  poolSharePct,
  referenceGapPct,
  tradeRisks,
} from '../src/core/rwaRisk.js';
import { createCoingeckoRwa } from '../src/providers/coingeckoRwa.js';
import { RWA_ASSETS, rwaAssetByMint, rwaAssetByName } from '../src/rwaAssets.js';
import { createFakeFetch, jsonResponse } from './helpers/fakeFetch.js';
import { createTestApp } from './helpers/testApp.js';

const NVDA = 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh';
const USDY = 'A1KLoBrKBde8Ty9qtNQUtq3C2ortoC3u7twggz7sEto6';
const SATURDAY_NOON_NY = Date.parse('2026-12-12T17:00:00Z');
const MONDAY_11_NY = Date.parse('2026-12-14T16:00:00Z');

function onchainBody(overrides = {}) {
  const prices = {};
  const reserves = {};
  const volumes = {};
  const changes = {};
  for (const asset of RWA_ASSETS) {
    prices[asset.mint] = '100';
    reserves[asset.mint] = '1000000';
    volumes[asset.mint] = '50000';
    changes[asset.mint] = '1.5';
  }
  Object.assign(prices, overrides.prices);
  Object.assign(reserves, overrides.reserves);
  return {
    data: {
      attributes: {
        token_prices: prices,
        total_reserve_in_usd: reserves,
        h24_volume_usd: volumes,
        h24_price_change_percentage: changes,
      },
    },
  };
}

function rwaMarketsBody(price = 99) {
  return RWA_ASSETS.filter((a) => a.referenceSource === 'rwa').map((a) => ({
    id: a.referenceId,
    tokenized_market_data: { current_price: price },
  }));
}

const coinBody = { 'ondo-us-dollar-yield': { usd: 100 } };
const poolsBody = {
  data: [
    { attributes: { name: 'NVDAx / SOL', reserve_in_usd: '300000' }, relationships: {} },
    {
      attributes: { name: 'NVDAx / USDC', reserve_in_usd: '2000000', volume_usd: { h24: '9' } },
      relationships: { dex: { data: { id: 'raydium-clmm' } } },
    },
  ],
};

const ONDO_NVDA = 'gEGtLTPNQ7jcg25zTetkbmF7teoDLcrfTnQfmn2ondo';
const VNX_GOLD = '9TPL8droGJ7jThsq4momaoz6uhTcvX2SeMqipoPmNa8R';
const versionsBody = (id) => ({
  tokens: [
    { symbol: 'nvdax', platforms: { solana: NVDA }, issuer_details: { name: 'xStocks' } },
    ...(id === 'nvidia'
      ? [
          {
            symbol: 'nvdaon',
            platforms: { solana: ONDO_NVDA },
            issuer_details: { name: 'Ondo Finance' },
          },
        ]
      : []),
    ...(id === 'gold'
      ? [{ symbol: 'vnxau', platforms: { solana: VNX_GOLD }, issuer_details: { name: 'VNX' } }]
      : []),
    { symbol: 'x', platforms: { ethereum: '0xabc' }, issuer_details: { name: 'Other' } },
  ],
});
const otherOnchain = (mint, price, reserve) => ({
  data: {
    attributes: { token_prices: { [mint]: price }, total_reserve_in_usd: { [mint]: reserve } },
  },
});

function handlerWith({ onchain = onchainBody(), rwa = rwaMarketsBody(), coin = coinBody } = {}) {
  return (url) => {
    if (url.includes(`token_price/${ONDO_NVDA}`))
      return jsonResponse(otherOnchain(ONDO_NVDA, '103.9', '1628'));
    if (url.includes(`token_price/${VNX_GOLD}`))
      return jsonResponse(otherOnchain(VNX_GOLD, '3.2', '265000'));
    const rwaId = url.match(/\/rwas\/([a-z0-9-]+)\?tokens=true/);
    if (rwaId) return jsonResponse(versionsBody(rwaId[1]));
    if (url.includes('/onchain/simple/'))
      return onchain ? jsonResponse(onchain) : jsonResponse({}, 500);
    if (url.includes('/rwas/markets')) return rwa ? jsonResponse(rwa) : jsonResponse({}, 500);
    if (url.includes('/simple/price')) return coin ? jsonResponse(coin) : jsonResponse({}, 500);
    if (url.includes('/pools')) return jsonResponse(poolsBody);
    return jsonResponse({}, 404);
  };
}

function setup(options = {}, clock = { now: SATURDAY_NOON_NY }) {
  const fake = createFakeFetch(handlerWith(options));
  const config = loadConfig({ COINGECKO_API_KEY: 'k', COINGECKO_API_TIER: 'pro' }).coingecko;
  const coingecko = {
    getMetadata: async () => ({ [NVDA]: { imageUrl: 'https://coin-images.coingecko.com/x.png' } }),
  };
  const rwa = createCoingeckoRwa({
    config,
    coingecko,
    fetchImpl: fake.fetchImpl,
    now: () => clock.now,
  });
  const { app } = createTestApp({ rwa });
  return { app, calls: fake.calls, rwa };
}

describe('curated asset list', () => {
  it('finds assets by name, ticker and mint, and nothing else', () => {
    expect(rwaAssetByName('NVIDIA').mint).toBe(NVDA);
    expect(rwaAssetByName(' nvdax ').mint).toBe(NVDA);
    expect(rwaAssetByName('treasuries').mint).toBe(USDY);
    expect(rwaAssetByName('bonk')).toBeNull();
    expect(rwaAssetByMint(USDY).kind).toBe('treasury');
    expect(rwaAssetByMint('So11111111111111111111111111111111111111112')).toBeNull();
  });

  it('has one token per asset and unique aliases', () => {
    const mints = RWA_ASSETS.map((a) => a.mint);
    const aliases = RWA_ASSETS.flatMap((a) => a.aliases);
    expect(new Set(mints).size).toBe(mints.length);
    expect(new Set(aliases).size).toBe(aliases.length);
  });
});

describe('reference gap and risk rules', () => {
  it('computes the gap and fails closed on missing values', () => {
    expect(referenceGapPct(102, 100)).toBeCloseTo(2);
    expect(referenceGapPct(null, 100)).toBeNull();
    expect(referenceGapPct(100, 0)).toBeNull();
  });

  it('warns over 2 percent and needs a third confirm over 5 percent', () => {
    expect(gapNeedsWarning(2.1)).toBe(true);
    expect(gapNeedsWarning(-1.9)).toBe(false);
    expect(gapNeedsWarning(null)).toBe(false);
    expect(assetRisks({ gapPct: 3.9, liquidityUsd: 1e6 })).toEqual([]);
    expect(assetRisks({ gapPct: -5.1, liquidityUsd: 1e6 })).toEqual([RWA_RISKS.gapWide]);
  });

  it('flags thin or unknown liquidity and unknown gaps', () => {
    expect(assetRisks({ gapPct: 0, liquidityUsd: 1628 })).toEqual([RWA_RISKS.liquidityLow]);
    expect(assetRisks({ gapPct: null, liquidityUsd: null })).toEqual([
      RWA_RISKS.gapUnknown,
      RWA_RISKS.liquidityUnknown,
    ]);
  });

  it('flags trades over 2 percent of the biggest pool', () => {
    expect(poolSharePct(5, 2_000_000)).toBeCloseTo(0.00025);
    expect(tradeRisks({ sharePct: 0.5 })).toEqual([]);
    expect(tradeRisks({ sharePct: 2.5 })).toEqual([RWA_RISKS.tradeLarge]);
    expect(tradeRisks({ sharePct: poolSharePct(null, 100) })).toEqual([
      RWA_RISKS.tradeShareUnknown,
    ]);
  });
});

describe('US market hours', () => {
  it('is closed on weekends, holidays and outside 9:30 to 4 in New York', () => {
    expect(usMarketOpen(SATURDAY_NOON_NY)).toBe(false);
    expect(usMarketOpen(MONDAY_11_NY)).toBe(true);
    expect(usMarketOpen(Date.parse('2026-12-14T14:00:00Z'))).toBe(false);
    expect(usMarketOpen(Date.parse('2026-12-14T21:30:00Z'))).toBe(false);
    expect(usMarketOpen(Date.parse('2026-12-25T16:00:00Z'))).toBe(false);
    expect(usMarketOpen(Date.parse('2026-12-24T19:00:00Z'))).toBe(false);
    expect(usMarketOpen(Date.parse('2026-12-24T17:00:00Z'))).toBe(true);
  });
});

describe('GET /v1/rwa', () => {
  it('lists every curated asset with price, reference, gap and liquidity', async () => {
    const { app } = setup();
    const res = await request(app).get('/v1/rwa');
    expect(res.status).toBe(200);
    expect(res.body.usMarketOpen).toBe(false);
    expect(res.body.assets).toHaveLength(RWA_ASSETS.length);
    const nvda = res.body.assets.find((a) => a.mint === NVDA);
    expect(nvda).toMatchObject({
      name: 'NVIDIA',
      issuer: 'xStocks',
      priceUsd: 100,
      referenceUsd: 99,
      liquidityUsd: 1000000,
      volume24hUsd: 50000,
      risks: [],
      imageUrl: 'https://coin-images.coingecko.com/x.png',
    });
    expect(nvda.gapPct).toBeCloseTo(1.0101, 3);
    expect(res.body.assets.find((a) => a.mint === USDY).referenceUsd).toBe(100);
  });

  it('says unavailable instead of guessing when a price is missing', async () => {
    const { app } = setup({
      onchain: onchainBody({ prices: { [NVDA]: null }, reserves: { [NVDA]: null } }),
    });
    const nvda = (await request(app).get('/v1/rwa')).body.assets.find((a) => a.mint === NVDA);
    expect(nvda.priceUsd).toBeNull();
    expect(nvda.gapPct).toBeNull();
    expect(nvda.risks).toEqual([RWA_RISKS.gapUnknown, RWA_RISKS.liquidityUnknown]);
  });

  it('keeps live prices when only the reference call fails', async () => {
    const { app } = setup({ rwa: null });
    const nvda = (await request(app).get('/v1/rwa')).body.assets.find((a) => a.mint === NVDA);
    expect(nvda.priceUsd).toBe(100);
    expect(nvda.referenceUsd).toBeNull();
    expect(nvda.risks).toContain(RWA_RISKS.gapUnknown);
  });

  it('returns provider_unavailable when every provider call fails', async () => {
    const { app } = setup({ onchain: null, rwa: null, coin: null });
    const res = await request(app).get('/v1/rwa');
    expect(res.status).toBe(503);
    expect(res.body.code).toBe('provider_unavailable');
  });

  it('shares one cached result between users', async () => {
    const { app, calls } = setup();
    await request(app).get('/v1/rwa');
    await request(app).get('/v1/rwa');
    expect(calls.filter((c) => c.url.includes('/rwas/markets'))).toHaveLength(1);
    expect(
      calls.every((c) => !c.url.includes('k=') && c.init.headers['x-cg-pro-api-key'] === 'k'),
    ).toBe(true);
  });
});

describe('GET /v1/rwa/:mint', () => {
  it('adds the biggest pool', async () => {
    const { app } = setup();
    const res = await request(app).get(`/v1/rwa/${NVDA}`);
    expect(res.status).toBe(200);
    expect(res.body.asset.mint).toBe(NVDA);
    expect(res.body.topPool).toEqual({
      name: 'NVDAx / USDC',
      dex: 'raydium-clmm',
      reserveUsd: 2000000,
      volume24hUsd: 9,
    });
  });

  it('refuses tokens outside the curated list', async () => {
    const { app } = setup();
    const res = await request(app).get('/v1/rwa/So11111111111111111111111111111111111111112');
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('unknown_token');
    expect((await request(app).get('/v1/rwa/nope')).body.code).toBe('unknown_token');
  });
});

describe('other issuers of a listed asset', () => {
  it("checks another issuer's token against the same reference and names the listed one", async () => {
    const { app } = setup();
    const res = await request(app).get(`/v1/rwa/${ONDO_NVDA}`);
    expect(res.status).toBe(200);
    expect(res.body.asset).toMatchObject({
      mint: ONDO_NVDA,
      name: 'NVIDIA',
      symbol: 'NVDAON',
      issuer: 'Ondo Finance',
      listed: false,
      priceUsd: 103.9,
      referenceUsd: 99,
      liquidityUsd: 1628,
      gapWarning: true,
      risks: [RWA_RISKS.notListed, RWA_RISKS.liquidityLow],
    });
    expect(res.body.listedVersion).toMatchObject({ mint: NVDA, issuer: 'xStocks' });
  });

  it('does not compare a token that tracks a different amount of the asset', async () => {
    const { app } = setup();
    const res = await request(app).get(`/v1/rwa/${VNX_GOLD}`);
    expect(res.body.asset.risks).toEqual([RWA_RISKS.notListed, RWA_RISKS.gapNotComparable]);
    expect(res.body.asset.gapWarning).toBe(false);
  });

  it('knows listed mints and other issuers, and nothing else', async () => {
    const { rwa } = setup();
    expect(await rwa.isKnown(NVDA)).toBe(true);
    expect(await rwa.isKnown(ONDO_NVDA)).toBe(true);
    expect(await rwa.isKnown('So11111111111111111111111111111111111111112')).toBe(false);
  });

  it('does not cache an issuer list with a failed asset, so warnings come back', async () => {
    let failGold = true;
    const handler = handlerWith();
    const fake = createFakeFetch((url) =>
      failGold && url.includes('/rwas/gold?tokens=true') ? jsonResponse({}, 500) : handler(url),
    );
    const config = loadConfig({ COINGECKO_API_KEY: 'k', COINGECKO_API_TIER: 'pro' }).coingecko;
    const rwa = createCoingeckoRwa({
      config,
      coingecko: { getMetadata: async () => ({}) },
      fetchImpl: fake.fetchImpl,
      now: () => SATURDAY_NOON_NY,
    });
    expect(await rwa.isKnown(VNX_GOLD)).toBe(false);
    failGold = false;
    expect(await rwa.isKnown(VNX_GOLD)).toBe(true);
  });

  it('caches the issuer list for an hour, shared by all users', async () => {
    const { rwa, calls } = setup();
    await rwa.isKnown(ONDO_NVDA);
    await rwa.isKnown(VNX_GOLD);
    expect(calls.filter((c) => c.url.includes('/rwas/nvidia?tokens=true'))).toHaveLength(1);
  });
});
