import { v0Message } from './messageBuilder.js';

export const WSOL = 'So11111111111111111111111111111111111111112';
export const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
export const ONE_SOL = 1_000_000_000n;
const SIGNATURE_BYTES = 64;
const MESSAGE = v0Message({
  signers: [new Array(32).fill(11)],
  instructions: [{ program: 1, accounts: [0, 2], data: [7] }],
});

export function transactionBase64({ signature = 0, message = MESSAGE } = {}) {
  const bytes = [1, ...new Array(SIGNATURE_BYTES).fill(signature), ...message];
  return Buffer.from(bytes).toString('base64');
}

export function fakeSolana({ lamports = ONE_SOL, tokens = [] } = {}) {
  const calls = [];
  return {
    calls,
    async getHoldings(owner) {
      calls.push(owner);
      return { lamports: lamports.toString(), tokens };
    },
  };
}

export function fakeCoingecko() {
  return {
    async getMetadata(mints) {
      return Object.fromEntries(
        mints.map((m) => [
          m,
          m === USDC ? { symbol: 'USDC', name: 'USD Coin', decimals: 6 } : { symbol: null },
        ]),
      );
    },
    async getPrices(mints) {
      return Object.fromEntries(mints.map((m) => [m, m === WSOL ? { priceUsd: 150 } : null]));
    },
  };
}

export function orderBody(overrides = {}) {
  return {
    inAmount: '100000000',
    outAmount: '15000000',
    otherAmountThreshold: '14935500',
    slippageBps: 43,
    priceImpactPct: '-0.0007',
    feeBps: 2,
    signatureFeeLamports: 5000,
    prioritizationFeeLamports: 4581,
    rentFeeLamports: 0,
    requestId: 'req-1',
    transaction: transactionBase64(),
    ...overrides,
  };
}

export function fakeJupiter({ order = orderBody(), execute } = {}) {
  const calls = { order: [], execute: [] };
  return {
    calls,
    async order(params) {
      calls.order.push(params);
      return { ...order, transaction: params.taker ? order.transaction : null };
    },
    async execute(params) {
      calls.execute.push(params);
      return (
        execute ?? {
          status: 'Success',
          signature: 'sig123',
          code: 0,
          totalOutputAmount: '15000000',
        }
      );
    },
  };
}
