import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';
import { createCoingeckoProvider } from '../src/providers/coingecko.js';
import {
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  WSOL_MINT,
  createSolanaProvider,
} from '../src/providers/solana.js';
import { createWalletService } from '../src/services/walletService.js';
import { createFakeFetch, jsonResponse } from './helpers/fakeFetch.js';
import { createTestApp } from './helpers/testApp.js';

const OWNER = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const DEMO = 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm';
const BONK = 'BonkMint1111111111111111111111111111111111';
const XSTOCK = 'XstockMint111111111111111111111111111111111';
const MYSTERY = 'MysteryMint11111111111111111111111111111111';
const NOW = 1_800_000_000_000;

function tokenAccount(mint, amount, decimals) {
  return { account: { data: { parsed: { info: { mint, tokenAmount: { amount, decimals } } } } } };
}

function rpcHandler({ failRpc = false } = {}) {
  return (init) => {
    if (failRpc) return jsonResponse({ error: { code: -1 } });
    const { method, params } = JSON.parse(init.body);
    if (method === 'getBalance') return jsonResponse({ result: { value: 2_500_000_000 } });
    if (params[1].programId === TOKEN_PROGRAM_ID) {
      return jsonResponse({
        result: { value: [tokenAccount(BONK, '150000000', 5), tokenAccount(MYSTERY, '7000', 2)] },
      });
    }
    if (params[1].programId === TOKEN_2022_PROGRAM_ID) {
      return jsonResponse({ result: { value: [tokenAccount(XSTOCK, '2000000000', 8)] } });
    }
    return jsonResponse({ error: { code: -32601 } });
  };
}

function coingeckoHandler(url) {
  if (url.includes('/token_price/')) {
    return jsonResponse({
      data: {
        attributes: {
          token_prices: {
            [WSOL_MINT]: '60.0',
            [BONK]: '0.00002',
            [XSTOCK]: '250.5',
            [MYSTERY]: null,
          },
          h24_price_change_percentage: { [WSOL_MINT]: '-1.5', [BONK]: '12.25', [XSTOCK]: '0.4' },
        },
      },
    });
  }
  if (url.includes('/tokens/multi/')) {
    return jsonResponse({
      data: [
        { attributes: { address: WSOL_MINT, name: 'Wrapped SOL', symbol: 'SOL' } },
        { attributes: { address: BONK, name: 'Bonk', symbol: 'Bonk' } },
        { attributes: { address: XSTOCK, name: 'Tesla xStock', symbol: 'TSLAx' } },
      ],
    });
  }
  return jsonResponse({}, 404);
}

function buildService({ failRpc = false, failCoingecko = false } = {}) {
  const fake = createFakeFetch((url, init) => {
    if (url.startsWith('https://rpc.test')) return rpcHandler({ failRpc })(init);
    if (failCoingecko) return jsonResponse({ status: { error_code: 429 } }, 429);
    return coingeckoHandler(url);
  });
  const config = loadConfig({ COINGECKO_API_KEY: 'cg-key', COINGECKO_API_TIER: 'demo' });
  const walletService = createWalletService({
    solana: createSolanaProvider({ rpcUrl: 'https://rpc.test', fetchImpl: fake.fetchImpl }),
    coingecko: createCoingeckoProvider({
      config: config.coingecko,
      fetchImpl: fake.fetchImpl,
      now: () => NOW,
    }),
    now: () => NOW,
  });
  return { walletService, calls: fake.calls };
}

describe('GET /v1/wallet/:address', () => {
  it('returns SOL, Token and Token-2022 holdings priced by CoinGecko, sorted by value', async () => {
    const { walletService } = buildService();
    const { app } = createTestApp({ walletService });
    const res = await request(app).get(`/v1/wallet/${OWNER}`);
    expect(res.status).toBe(200);
    expect(res.body.pricing).toBe('ok');
    expect(res.body.holdings.map((h) => h.symbol)).toEqual(['TSLAx', 'SOL', 'Bonk', null]);
    const sol = res.body.holdings.find((h) => h.native);
    expect(sol).toMatchObject({ uiAmount: '2.5', priceUsd: 60, valueUsd: 150, change24hPct: -1.5 });
    expect(res.body.totalUsd).toBeCloseTo(5010 + 150 + 0.03, 6);
    expect(res.body.pricedCount).toBe(3);
    expect(res.body.priceSource).toBe('CoinGecko');
    expect(res.body.holdings.every((h) => h.assetKind === null)).toBe(true);
  });

  it('never guesses a price for an unpriced token (INV-4)', async () => {
    const { walletService } = buildService();
    const { app } = createTestApp({ walletService });
    const res = await request(app).get(`/v1/wallet/${OWNER}`);
    const mystery = res.body.holdings.find((h) => h.mint === MYSTERY);
    expect(mystery).toMatchObject({
      priceUsd: null,
      valueUsd: null,
      change24hPct: null,
      uiAmount: '70',
    });
  });

  it('still returns balances when CoinGecko is down, marked unpriced', async () => {
    const { walletService } = buildService({ failCoingecko: true });
    const { app } = createTestApp({ walletService });
    const res = await request(app).get(`/v1/wallet/${OWNER}`);
    expect(res.status).toBe(200);
    expect(res.body.pricing).toBe('unavailable');
    expect(res.body.holdings.every((h) => h.priceUsd === null)).toBe(true);
    expect(res.body.totalUsd).toBe(0);
  });

  it('returns rpc_unavailable when Solana fails', async () => {
    const { walletService } = buildService({ failRpc: true });
    const { app } = createTestApp({ walletService });
    const res = await request(app).get(`/v1/wallet/${OWNER}`);
    expect(res.status).toBe(503);
    expect(res.body.code).toBe('rpc_unavailable');
  });

  it('rejects an invalid address', async () => {
    const { walletService } = buildService();
    const { app } = createTestApp({ walletService });
    const res = await request(app).get('/v1/wallet/0xabc');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('invalid_address');
  });

  it('resolves "demo" to the server demo wallet', async () => {
    const { walletService, calls } = buildService();
    const { app } = createTestApp({ walletService, env: { DEMO_WALLET_ADDRESS: DEMO } });
    const res = await request(app).get('/v1/wallet/demo');
    expect(res.body).toMatchObject({ address: DEMO, isDemo: true });
    expect(JSON.parse(calls[0].init.body).params[0]).toBe(DEMO);
  });

  it('says so when no demo wallet is configured', async () => {
    const { walletService } = buildService();
    const { app } = createTestApp({ walletService });
    const res = await request(app).get('/v1/wallet/demo');
    expect(res.body.code).toBe('invalid_address');
    expect(res.body.message).toContain('demo wallet');
  });

  it('shares the CoinGecko cache across users (one fetch for repeated reads)', async () => {
    const { walletService, calls } = buildService();
    const { app } = createTestApp({ walletService });
    await request(app).get(`/v1/wallet/${OWNER}`);
    await request(app).get(`/v1/wallet/${OWNER}`);
    const coingeckoCalls = calls.filter((c) => !c.url.startsWith('https://rpc.test'));
    expect(coingeckoCalls).toHaveLength(2);
  });

  it('sends the CoinGecko key only in the header, never in a response (INV-5)', async () => {
    const { walletService, calls } = buildService();
    const { app } = createTestApp({ walletService });
    const res = await request(app).get(`/v1/wallet/${OWNER}`);
    const cg = calls.find((c) => c.url.includes('/token_price/'));
    expect(cg.init.headers['x-cg-demo-api-key']).toBe('cg-key');
    expect(cg.url).not.toContain('cg-key');
    expect(res.text).not.toContain('cg-key');
  });
});
