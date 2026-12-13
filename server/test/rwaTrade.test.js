import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { RWA_RISKS } from '../src/core/rwaRisk.js';
import { createSwapService } from '../src/services/swapService.js';
import { USDC, fakeJupiter, fakeSolana } from './helpers/swapFakes.js';
import { createTestApp } from './helpers/testApp.js';

const NVDA = 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh';
const DEMO = 'GThUX1Atko4tqhN2NaiTazWSeFWMuiUvfFnyJyUghFMJ';
const FIVE_USDC = '5000000';

function coingecko() {
  return {
    async getMetadata(mints) {
      return Object.fromEntries(
        mints.map((m) => [
          m,
          m === USDC
            ? { symbol: 'USDC', name: 'USD Coin', decimals: 6 }
            : { symbol: 'NVDAx', name: 'NVIDIA xStock', decimals: 8 },
        ]),
      );
    },
    async getPrices(mints) {
      return Object.fromEntries(mints.map((m) => [m, m === USDC ? { priceUsd: 1 } : null]));
    },
  };
}

function detail({
  gapPct = 0.2,
  liquidityUsd = 4_000_000,
  risks = [],
  reserveUsd = 2_000_000,
} = {}) {
  return {
    usMarketOpen: false,
    asset: {
      mint: NVDA,
      priceUsd: 128.3,
      referenceUsd: 128,
      gapPct,
      gapWarning: false,
      liquidityUsd,
      risks,
    },
    topPool: { name: 'NVDAx / USDC', dex: 'raydium-clmm', reserveUsd, volume24hUsd: 1 },
  };
}

function setup(rwa) {
  const solana = fakeSolana({ tokens: [{ mint: USDC, amount: '100000000', decimals: 6 }] });
  const swapService = createSwapService({
    solana,
    coingecko: coingecko(),
    jupiter: fakeJupiter(),
    rwa,
  });
  const { app } = createTestApp({ swapService, env: { DEMO_WALLET_ADDRESS: DEMO } });
  return app;
}

function quote(app, { mintIn = USDC, mintOut = NVDA, amountIn = FIVE_USDC } = {}) {
  return request(app).post('/v1/swap/quote').send({ address: DEMO, mintIn, mintOut, amountIn });
}

describe('swap quotes for curated assets', () => {
  it('adds issuer, gap, liquidity and pool share, with no extra confirm when healthy', async () => {
    const res = await quote(setup({ detail: async () => detail() }));
    expect(res.status).toBe(200);
    expect(res.body.rwa).toMatchObject({
      mint: NVDA,
      side: 'buy',
      name: 'NVIDIA',
      issuer: 'xStocks',
      gapPct: 0.2,
      liquidityUsd: 4_000_000,
      topPool: { name: 'NVDAx / USDC', reserveUsd: 2_000_000 },
      usMarketOpen: false,
      risks: [],
      needsExtraConfirm: false,
    });
    expect(res.body.rwa.tradeSharePct).toBeCloseTo(0.00025);
  });

  it('needs a third confirm when the asset is thin or off its reference', async () => {
    const res = await quote(
      setup({ detail: async () => detail({ gapPct: 6, risks: [RWA_RISKS.gapWide] }) }),
    );
    expect(res.body.rwa.needsExtraConfirm).toBe(true);
    expect(res.body.rwa.risks).toEqual([RWA_RISKS.gapWide]);
  });

  it('needs a third confirm when the trade is big for the biggest pool', async () => {
    const res = await quote(setup({ detail: async () => detail({ reserveUsd: 100 }) }));
    expect(res.body.rwa.risks).toEqual([RWA_RISKS.tradeLarge]);
    expect(res.body.rwa.needsExtraConfirm).toBe(true);
  });

  it('fails closed when the asset data cannot be read', async () => {
    const res = await quote(
      setup({
        detail: async () => {
          throw new Error('down');
        },
      }),
    );
    expect(res.status).toBe(200);
    expect(res.body.rwa.needsExtraConfirm).toBe(true);
    expect(res.body.rwa.risks).toEqual([
      RWA_RISKS.gapUnknown,
      RWA_RISKS.liquidityUnknown,
      RWA_RISKS.tradeShareUnknown,
    ]);
  });

  it('marks selling a curated asset as a sell', async () => {
    const solana = fakeSolana({ tokens: [{ mint: NVDA, amount: '10000000', decimals: 8 }] });
    const swapService = createSwapService({
      solana,
      coingecko: coingecko(),
      jupiter: fakeJupiter(),
      rwa: { detail: async () => detail() },
    });
    const { app } = createTestApp({ swapService, env: { DEMO_WALLET_ADDRESS: DEMO } });
    const res = await quote(app, { mintIn: NVDA, mintOut: USDC, amountIn: '1000000' });
    expect(res.body.rwa.side).toBe('sell');
    expect(res.body.rwa.risks).toEqual([RWA_RISKS.tradeShareUnknown]);
  });

  it('leaves ordinary swaps unchanged', async () => {
    const app = setup({ detail: async () => detail() });
    const res = await quote(app, { mintOut: 'So11111111111111111111111111111111111111112' });
    expect(res.body.rwa).toBeNull();
  });
});

describe("swap quotes for another issuer's version", () => {
  it('needs a third confirm and names the listed version', async () => {
    const ONDO = 'gEGtLTPNQ7jcg25zTetkbmF7teoDLcrfTnQfmn2ondo';
    const rwa = {
      isKnown: async (mint) => mint === ONDO,
      detail: async () => ({
        usMarketOpen: false,
        asset: {
          name: 'NVIDIA',
          symbol: 'NVDAON',
          kind: 'stock',
          issuer: 'Ondo Finance',
          gapPct: 3.9,
          liquidityUsd: 1628,
          risks: [RWA_RISKS.notListed, RWA_RISKS.liquidityLow],
        },
        topPool: { reserveUsd: 6922 },
        listedVersion: {
          mint: NVDA,
          name: 'NVIDIA',
          symbol: 'NVDAx',
          issuer: 'xStocks',
          liquidityUsd: 4e6,
          gapPct: 0.1,
        },
      }),
    };
    const res = await quote(setup(rwa), { mintOut: ONDO });
    expect(res.body.rwa).toMatchObject({
      listed: false,
      issuer: 'Ondo Finance',
      needsExtraConfirm: true,
      listedVersion: { issuer: 'xStocks', liquidityUsd: 4e6 },
    });
    expect(res.body.rwa.risks).toEqual([RWA_RISKS.notListed, RWA_RISKS.liquidityLow]);
  });
});

describe('token search for curated assets', () => {
  it('resolves a spoken name to the curated mint without a provider call', async () => {
    let called = false;
    const market = {
      searchTokens: async () => {
        called = true;
        return [];
      },
    };
    const { app } = createTestApp({ market, coingecko: coingecko() });
    const res = await request(app).get('/v1/tokens/search?q=nvidia&purpose=trade');
    expect(res.body).toMatchObject({ status: 'one', token: { mint: NVDA, symbol: 'NVDAx' } });
    expect(called).toBe(false);
  });
});
