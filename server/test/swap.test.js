import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { changedPart, sameMessage, transactionMessage } from '../src/core/transactionMessage.js';
import { QUOTE_TTL_MS, createSwapService, EXECUTE_WINDOW_MS } from '../src/services/swapService.js';
import { SOL_FEE_RESERVE_LAMPORTS } from '../src/services/swapQuote.js';
import {
  ONE_SOL,
  USDC,
  WSOL,
  fakeCoingecko,
  fakeJupiter,
  fakeSolana,
  orderBody,
  transactionBase64,
} from './helpers/swapFakes.js';
import { createTestApp, signIn } from './helpers/testApp.js';
import { createTestWallet } from './helpers/wallets.js';

const TENTH_SOL = (ONE_SOL / 10n).toString();
const DEMO = 'GThUX1Atko4tqhN2NaiTazWSeFWMuiUvfFnyJyUghFMJ';

function setup({ solana = fakeSolana(), jupiter = fakeJupiter() } = {}) {
  const clock = { now: 1_800_000_000_000 };
  const swapService = createSwapService({
    solana,
    coingecko: fakeCoingecko(),
    jupiter,
    now: () => clock.now,
  });
  const { app } = createTestApp({ swapService, clock, env: { DEMO_WALLET_ADDRESS: DEMO } });
  return { app, clock, solana, jupiter, agent: request.agent(app) };
}

async function signedInSetup(options) {
  const ctx = setup(options);
  const wallet = createTestWallet();
  await signIn(ctx.agent, wallet);
  return { ...ctx, wallet };
}

const quoteBody = (amountIn = TENTH_SOL) => ({ mintIn: WSOL, mintOut: USDC, amountIn });

describe('transaction message check', () => {
  it('compares only the message, not the signatures', () => {
    const unsigned = transactionBase64();
    expect(sameMessage(unsigned, transactionBase64({ signature: 9 }))).toBe(true);
    expect(sameMessage(unsigned, transactionBase64({ signature: 9, message: [128, 9] }))).toBe(
      false,
    );
    expect(transactionMessage('')).toBeNull();
    expect(transactionMessage(Buffer.from([0]).toString('base64'))).toBeNull();
  });
});

function v0Transaction({ keyByte = 1, blockhashByte = 2, instructions = [0] } = {}) {
  const message = [
    128,
    1,
    0,
    1,
    2,
    ...new Array(32).fill(keyByte),
    ...new Array(32).fill(3),
    ...new Array(32).fill(blockhashByte),
    ...instructions,
  ];
  return Buffer.from([1, ...new Array(64).fill(0), ...message]).toString('base64');
}

describe('which part a wallet changed', () => {
  it('names the accounts, blockhash or instructions', () => {
    const quoted = v0Transaction();
    expect(changedPart(quoted, v0Transaction())).toBeNull();
    expect(changedPart(quoted, v0Transaction({ keyByte: 9 }))).toBe('accounts');
    expect(changedPart(quoted, v0Transaction({ blockhashByte: 9 }))).toBe('blockhash');
    expect(changedPart(quoted, v0Transaction({ instructions: [1, 5] }))).toBe('instructions');
    expect(changedPart(quoted, '')).toBe('transaction');
  });
});

describe('POST /v1/swap/quote', () => {
  it('needs a session unless a read-only address is given', async () => {
    const { agent } = setup();
    const res = await agent.post('/v1/swap/quote').send(quoteBody());
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('not_signed_in');
  });

  it('quotes for the session wallet with a transaction and full read-back data', async () => {
    const { agent, wallet, solana, jupiter } = await signedInSetup();
    const res = await agent.post('/v1/swap/quote').send(quoteBody());
    expect(res.status).toBe(200);
    expect(solana.calls).toEqual([wallet.address]);
    expect(jupiter.calls.order[0]).toMatchObject({ taker: wallet.address, amount: TENTH_SOL });
    expect(res.body).toMatchObject({
      requestId: 'req-1',
      readOnly: false,
      amountIn: TENTH_SOL,
      amountOut: '15000000',
      minAmountOut: '14935500',
      tokenIn: { symbol: 'SOL', decimals: 9 },
      tokenOut: { symbol: 'USDC', decimals: 6 },
      slippageBps: 43,
      feeBps: 2,
      networkFeeLamports: '9581',
      highPriceImpact: false,
    });
    expect(res.body.inValueUsd).toBeCloseTo(15);
    expect(res.body.priceImpactPct).toBeCloseTo(0.07);
    expect(Date.parse(res.body.expiresAt) - Date.parse(res.body.quotedAt)).toBe(QUOTE_TTL_MS);
    expect(res.body.transaction).toBe(transactionBase64());
  });

  it('ignores a wallet in the body for signed-in quotes (INV-10)', async () => {
    const { agent, wallet, solana } = await signedInSetup();
    const other = createTestWallet();
    await agent.post('/v1/swap/quote').send({ ...quoteBody(), wallet: other.address });
    expect(solana.calls).toEqual([wallet.address]);
  });

  it('gives a read-only quote without a transaction for the demo wallet', async () => {
    const { agent, solana, jupiter } = setup();
    const res = await agent.post('/v1/swap/quote').send({ ...quoteBody(), address: 'demo' });
    expect(res.status).toBe(200);
    expect(solana.calls).toEqual([DEMO]);
    expect(jupiter.calls.order[0].taker).toBeNull();
    expect(res.body).toMatchObject({ readOnly: true, transaction: null, networkFeeLamports: null });
  });

  it('safety lab 1: blocks a swap bigger than the balance before any quote', async () => {
    const { agent, jupiter } = await signedInSetup();
    const res = await agent.post('/v1/swap/quote').send(quoteBody((10n * ONE_SOL).toString()));
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      code: 'insufficient_balance',
      message: 'You only have 1 SOL. Nothing was sent.',
    });
    expect(jupiter.calls.order).toHaveLength(0);
  });

  it('keeps a SOL reserve for network fees', async () => {
    const { agent } = await signedInSetup();
    const amount = (ONE_SOL - SOL_FEE_RESERVE_LAMPORTS + 1n).toString();
    const res = await agent.post('/v1/swap/quote').send(quoteBody(amount));
    expect(res.body.code).toBe('insufficient_balance');
    expect(res.body.message).toContain('keeps 0.01 SOL for network fees');
  });

  it('says so when the wallet holds none of the token', async () => {
    const { agent } = await signedInSetup();
    const res = await agent
      .post('/v1/swap/quote')
      .send({ mintIn: USDC, mintOut: WSOL, amountIn: '1' });
    expect(res.body).toMatchObject({
      code: 'insufficient_balance',
      message: "You don't have any USDC. Nothing was sent.",
    });
  });

  it('rejects bad amounts, same-token swaps and bad mints', async () => {
    const { agent } = await signedInSetup();
    for (const amountIn of ['0', '1.5', '-1', 5, '1'.repeat(21)]) {
      const res = await agent.post('/v1/swap/quote').send({ ...quoteBody(), amountIn });
      expect(res.body.code).toBe('command_not_understood');
    }
    const same = await agent.post('/v1/swap/quote').send({ ...quoteBody(), mintOut: WSOL });
    expect(same.body.message).toBe('Choose two different tokens.');
    const bad = await agent.post('/v1/swap/quote').send({ ...quoteBody(), mintOut: 'nope' });
    expect(bad.body.code).toBe('unknown_token');
  });

  it('fails closed when the output token decimals are unknown', async () => {
    const { agent } = await signedInSetup();
    const res = await agent
      .post('/v1/swap/quote')
      .send({ ...quoteBody(), mintOut: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263' });
    expect(res.body.code).toBe('unknown_token');
  });

  it('flags price impact over 5 percent', async () => {
    const jupiter = fakeJupiter({ order: orderBody({ priceImpactPct: '-0.072' }) });
    const { agent } = await signedInSetup({ jupiter });
    const res = await agent.post('/v1/swap/quote').send(quoteBody());
    expect(res.body.highPriceImpact).toBe(true);
    expect(res.body.priceImpactPct).toBeCloseTo(7.2);
  });

  it('maps Jupiter build errors to plain sentences', async () => {
    const jupiter = fakeJupiter({ order: orderBody({ transaction: '', errorCode: 2 }) });
    const { agent } = await signedInSetup({ jupiter });
    const res = await agent.post('/v1/swap/quote').send(quoteBody());
    expect(res.body).toMatchObject({
      code: 'insufficient_balance',
      message: "You don't have enough SOL for the network fee. Nothing was sent.",
    });
  });
});

describe('POST /v1/swap/execute', () => {
  async function quoted(options) {
    const ctx = await signedInSetup(options);
    await ctx.agent.post('/v1/swap/quote').send(quoteBody());
    return ctx;
  }
  const signed = () => ({
    requestId: 'req-1',
    signedTransaction: transactionBase64({ signature: 7 }),
  });

  it('lands a signed transaction that matches the quote', async () => {
    const { agent, jupiter } = await quoted();
    const res = await agent.post('/v1/swap/execute').send(signed());
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: 'success',
      signature: 'sig123',
      amountOut: '15000000',
    });
    expect(jupiter.calls.execute[0].requestId).toBe('req-1');
  });

  it('is single use', async () => {
    const { agent } = await quoted();
    await agent.post('/v1/swap/execute').send(signed());
    const again = await agent.post('/v1/swap/execute').send(signed());
    expect(again.body.code).toBe('quote_expired');
  });

  it('refuses a transaction that differs from the quote', async () => {
    const { agent, jupiter } = await quoted();
    const res = await agent.post('/v1/swap/execute').send({
      requestId: 'req-1',
      signedTransaction: transactionBase64({ signature: 7, message: [128, 6, 6] }),
    });
    expect(res.body.code).toBe('swap_failed');
    expect(res.body.message).toContain('Your wallet changed the transaction before signing');
    expect(res.body.message).toContain('Nothing was sent.');
    expect(jupiter.calls.execute).toHaveLength(0);
  });

  it('refuses after the execute window', async () => {
    const { agent, clock, jupiter } = await quoted();
    clock.now += EXECUTE_WINDOW_MS + 1;
    const res = await agent.post('/v1/swap/execute').send(signed());
    expect(res.body.code).toBe('quote_expired');
    expect(jupiter.calls.execute).toHaveLength(0);
  });

  it("refuses another user's quote (INV-10)", async () => {
    const { app } = await quoted();
    const stranger = request.agent(app);
    await signIn(stranger, createTestWallet());
    const res = await stranger.post('/v1/swap/execute').send(signed());
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('not_authorized');
  });

  it('needs a session', async () => {
    const { app } = await quoted();
    const res = await request(app).post('/v1/swap/execute').send(signed());
    expect(res.body.code).toBe('not_signed_in');
  });

  it('reports a failed landing as swap_failed with the code', async () => {
    const jupiter = fakeJupiter({ execute: { status: 'Failed', code: -1000 } });
    const { agent } = await quoted({ jupiter });
    const res = await agent.post('/v1/swap/execute').send(signed());
    expect(res.body).toMatchObject({
      code: 'swap_failed',
      message: 'The swap did not go through. Jupiter code -1000.',
      retryable: true,
    });
  });

  it('never claims nothing happened when the landing result is unknown', async () => {
    const jupiter = fakeJupiter();
    jupiter.execute = async () => {
      throw new Error('timeout');
    };
    const { agent } = await quoted({ jupiter });
    const res = await agent.post('/v1/swap/execute').send(signed());
    expect(res.body).toMatchObject({
      code: 'swap_failed',
      message: 'I could not confirm whether the swap landed.',
      nextAction: 'Check your wallet history before trying again.',
    });
  });

  it('reports an expired landing as quote_expired', async () => {
    const jupiter = fakeJupiter({ execute: { status: 'Failed', code: -1005 } });
    const { agent } = await quoted({ jupiter });
    const res = await agent.post('/v1/swap/execute').send(signed());
    expect(res.body.code).toBe('quote_expired');
  });
});
