import { CANCEL_MESSAGE } from './helpers/messageBuilder.js';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { EarshotError } from '../src/errors.js';
import { createJupiterTrigger } from '../src/providers/jupiterTrigger.js';
import { createOrderService } from '../src/services/orderService.js';
import { createTriggerAuth } from '../src/services/triggerAuth.js';
import { createFakeFetch, jsonResponse } from './helpers/fakeFetch.js';
import { createMemoryStore } from './helpers/memoryStore.js';
import { WIF, fakeTrigger } from './helpers/orderFakes.js';
import { USDC, WSOL, fakeSolana, transactionBase64 } from './helpers/swapFakes.js';
import { createTestApp, signIn } from './helpers/testApp.js';
import { createTestWallet } from './helpers/wallets.js';

const WIF_HOLDING = { mint: WIF, amount: '50000000', decimals: 6, programId: 'x' };
const PRICES = { [WIF]: { priceUsd: 2.5 }, [USDC]: { priceUsd: 1 }, [WSOL]: { priceUsd: 150 } };
const META = {
  [WIF]: { symbol: '$WIF', name: 'dogwifhat', decimals: 6 },
  [USDC]: { symbol: 'USDC', name: 'USD Coin', decimals: 6 },
};

function setup({ trigger = fakeTrigger(), tokens = [WIF_HOLDING], prices = PRICES } = {}) {
  const clock = { now: 1_800_000_000_000 };
  const store = createMemoryStore();
  const coingecko = {
    getPrices: async (mints) => Object.fromEntries(mints.map((m) => [m, prices[m] ?? null])),
    getMetadata: async (mints) => Object.fromEntries(mints.map((m) => [m, META[m] ?? null])),
  };
  const triggerAuth = createTriggerAuth({ trigger, now: () => clock.now });
  const orderService = createOrderService({
    solana: fakeSolana({ tokens }),
    coingecko,
    trigger,
    auth: triggerAuth,
    store,
    now: () => clock.now,
  });
  const { app } = createTestApp({ store, orderService, triggerAuth, clock });
  return { app, clock, trigger, store };
}

async function signedIn(options) {
  const ctx = setup(options);
  const agent = request.agent(ctx.app);
  const wallet = createTestWallet();
  await signIn(agent, wallet);
  return { ...ctx, agent, wallet };
}

async function loggedInToJupiter(options) {
  const ctx = await signedIn(options);
  await ctx.agent.post('/v1/me/orders/auth').send({ signature: 'sig58' });
  return ctx;
}

const sellWif = (overrides = {}) => ({
  mintIn: WIF,
  mintOut: USDC,
  amountIn: '50000000',
  triggerMint: WIF,
  triggerPriceUsd: 3,
  ...overrides,
});

describe('Jupiter login for orders (/v1/me/orders/auth)', () => {
  it('needs a session', async () => {
    const { app } = setup();
    const res = await request(app).post('/v1/me/orders/auth').send({});
    expect(res.body.code).toBe('not_signed_in');
  });

  it('returns the challenge for the session wallet, then verifies and registers the vault', async () => {
    const { agent, wallet, trigger } = await signedIn();
    const first = await agent.post('/v1/me/orders/auth').send({ wallet: 'someone-else' });
    expect(first.body).toEqual({
      authenticated: false,
      challenge: `Sign this message for ${wallet.address}`,
    });
    const second = await agent.post('/v1/me/orders/auth').send({ signature: 'sig58' });
    expect(second.body).toEqual({ authenticated: true });
    expect(trigger.calls.find((c) => c.name === 'verify').args).toEqual([wallet.address, 'sig58']);
    expect(trigger.calls.some((c) => c.name === 'ensureVault')).toBe(true);
    const third = await agent.post('/v1/me/orders/auth').send({});
    expect(third.body).toEqual({ authenticated: true });
  });

  it('asks for the login again when the token expired and cannot refresh', async () => {
    const trigger = fakeTrigger({ expiresAt: new Date(1_800_000_030_000).toISOString() });
    const { agent } = await loggedInToJupiter({ trigger });
    const res = await agent.get('/v1/me/orders');
    expect(res.body).toMatchObject({ code: 'auth_failed' });
    expect(res.body.message).toBe('Jupiter needs a one-time login before limit orders.');
  });

  it('keeps each user on their own Jupiter token (INV-10)', async () => {
    const { app, agent, trigger, wallet } = await loggedInToJupiter();
    const other = request.agent(app);
    await signIn(other, createTestWallet());
    const res = await other.get('/v1/me/orders');
    expect(res.body.code).toBe('auth_failed');
    await agent.get('/v1/me/orders');
    expect(trigger.calls.filter((c) => c.name === 'history').map((c) => c.args[0])).toEqual([
      `access-${wallet.address}`,
    ]);
  });
});

describe('creating a limit order', () => {
  it('drafts with the trigger direction from the live price and a crafted deposit', async () => {
    const { agent, trigger, wallet } = await loggedInToJupiter();
    const res = await agent.post('/v1/me/orders').send(sellWif());
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      requestId: 'dep-1',
      amountIn: '50000000',
      triggerCondition: 'above',
      triggerPriceUsd: 3,
      currentPriceUsd: 2.5,
      tokenIn: { symbol: '$WIF', decimals: 6 },
      tokenOut: { symbol: 'USDC' },
    });
    expect(res.body.inValueUsd).toBeCloseTo(125);
    expect(trigger.calls.find((c) => c.name === 'craftDeposit').args[1]).toEqual({
      inputMint: WIF,
      outputMint: USDC,
      userAddress: wallet.address,
      amount: '50000000',
      orderType: 'price',
      orderSubType: 'single',
    });
    const below = await agent.post('/v1/me/orders').send(sellWif({ triggerPriceUsd: 2 }));
    expect(below.body.triggerCondition).toBe('below');
  });

  it('safety lab 6: blocks an order under $10 before contacting Jupiter', async () => {
    const { agent, trigger } = await loggedInToJupiter();
    const res = await agent.post('/v1/me/orders').send(sellWif({ amountIn: '800000' }));
    expect(res.body).toMatchObject({
      code: 'order_below_minimum',
      message: "That order is worth about $2.00. Jupiter's minimum is $10.",
    });
    expect(trigger.calls.some((c) => c.name === 'craftDeposit')).toBe(false);
  });

  it('fails closed without a price', async () => {
    const { agent } = await loggedInToJupiter({ prices: {} });
    const res = await agent.post('/v1/me/orders').send(sellWif());
    expect(res.body.code).toBe('price_unavailable');
  });

  it('checks the balance and asks for the Jupiter login first', async () => {
    const { agent } = await signedIn();
    const noLogin = await agent.post('/v1/me/orders').send(sellWif());
    expect(noLogin.body.code).toBe('auth_failed');
    const big = await agent.post('/v1/me/orders').send(sellWif({ amountIn: '90000000' }));
    expect(big.body).toMatchObject({ code: 'insufficient_balance' });
  });

  it('creates the order only with the signed deposit it crafted, once, for the same user', async () => {
    const { app, agent, trigger, store, wallet } = await loggedInToJupiter();
    await agent.post('/v1/me/orders').send(sellWif());
    const stranger = request.agent(app);
    await signIn(stranger, createTestWallet());
    const signed = { requestId: 'dep-1', signedTransaction: transactionBase64({ signature: 5 }) };
    const theirs = await stranger.post('/v1/me/orders').send(signed);
    expect(theirs.body.code).toBe('not_authorized');

    await agent.post('/v1/me/orders').send(sellWif());
    const tampered = await agent
      .post('/v1/me/orders')
      .send({ ...signed, signedTransaction: transactionBase64({ signature: 5, message: [1] }) });
    expect(tampered.body.code).toBe('swap_failed');

    await agent.post('/v1/me/orders').send(sellWif());
    const ok = await agent.post('/v1/me/orders').send(signed);
    expect(ok.body).toEqual({ id: 'order-1', txSignature: 'depositSig' });
    const body = trigger.calls.find((c) => c.name === 'createOrder').args[1];
    expect(body).toMatchObject({
      orderType: 'single',
      depositRequestId: 'dep-1',
      userPubkey: wallet.address,
      inputMint: WIF,
      inputAmount: '50000000',
      triggerCondition: 'above',
      triggerPriceUsd: 3,
    });
    expect(store.data.orders[0]).toMatchObject({ wallet: wallet.address, orderId: 'order-1' });
    const again = await agent.post('/v1/me/orders').send(signed);
    expect(again.body.code).toBe('quote_expired');
  });

  it('never says nothing happened when the create result is unknown', async () => {
    const trigger = fakeTrigger({ create: new EarshotError('provider_unavailable') });
    const { agent } = await loggedInToJupiter({ trigger });
    await agent.post('/v1/me/orders').send(sellWif());
    const res = await agent
      .post('/v1/me/orders')
      .send({ requestId: 'dep-1', signedTransaction: transactionBase64({ signature: 5 }) });
    expect(res.body.message).toBe('I could not confirm whether the order was placed.');
  });
});

describe('listing and cancelling orders', () => {
  const history = {
    orders: [
      {
        id: 'o1',
        orderState: 'open',
        inputMint: WIF,
        outputMint: USDC,
        triggerMint: WIF,
        initialInputAmount: '50000000',
        triggerPriceUsd: 3,
        triggerCondition: 'above',
        createdAt: 1,
      },
    ],
  };

  it('lists orders with symbols and decimals', async () => {
    const { agent } = await loggedInToJupiter({ trigger: fakeTrigger({ history }) });
    const res = await agent.get('/v1/me/orders');
    expect(res.body.orders[0]).toMatchObject({
      id: 'o1',
      state: 'open',
      inputSymbol: '$WIF',
      outputSymbol: 'USDC',
      inputDecimals: 6,
      amountIn: '50000000',
      triggerPriceUsd: 3,
    });
  });

  it('cancels in two steps with the signed withdrawal', async () => {
    const { agent, trigger } = await loggedInToJupiter();
    const start = await agent.delete('/v1/me/orders?id=o1');
    expect(start.body).toMatchObject({ id: 'o1', cancelRequestId: 'can-1' });
    const wrongOrder = await agent.delete('/v1/me/orders?id=o2').send({
      cancelRequestId: 'can-1',
      signedTransaction: transactionBase64({ signature: 3, message: CANCEL_MESSAGE }),
    });
    expect(wrongOrder.body.code).toBe('not_authorized');
    await agent.delete('/v1/me/orders?id=o1');
    const done = await agent.delete('/v1/me/orders?id=o1').send({
      cancelRequestId: 'can-1',
      signedTransaction: transactionBase64({ signature: 3, message: CANCEL_MESSAGE }),
    });
    expect(done.body).toEqual({ id: 'o1', txSignature: 'withdrawSig' });
    expect(trigger.calls.find((c) => c.name === 'confirmCancel').args[2]).toMatchObject({
      cancelRequestId: 'can-1',
    });
  });
});

describe('Jupiter Trigger provider', () => {
  const config = { baseUrl: 'https://api.jup.ag', apiKey: 'key' };
  const noWait = async (task) => task();

  it('maps the minimum error to order_below_minimum with the real value', async () => {
    const { fetchImpl } = createFakeFetch(() =>
      jsonResponse({ error: 'Order must be at least 10 USD (current value: 5.90 USD)' }, 400),
    );
    const trigger = createJupiterTrigger({ config, fetchImpl, gate: noWait });
    await expect(trigger.craftDeposit('t', {})).rejects.toMatchObject({
      code: 'order_below_minimum',
      message: "That order is worth about $5.90. Jupiter's minimum is $10.",
    });
  });

  it('registers a vault on first use and retries a craft once after a fresh vault', async () => {
    let craftTries = 0;
    const { fetchImpl, calls } = createFakeFetch((url) => {
      if (url.endsWith('/vault')) return jsonResponse({ error: 'Vault not found' }, 404);
      if (url.endsWith('/vault/register')) return jsonResponse({ vaultPubkey: 'v' });
      craftTries += 1;
      return craftTries === 1
        ? jsonResponse({ error: 'No vault registered for this user' }, 403)
        : jsonResponse({ requestId: 'r', transaction: 'tx' });
    });
    const trigger = createJupiterTrigger({
      config,
      fetchImpl,
      gate: noWait,
      sleep: async () => {},
    });
    expect(await trigger.ensureVault('t')).toEqual({ vaultPubkey: 'v' });
    expect(await trigger.craftDeposit('t', {})).toEqual({ requestId: 'r', transaction: 'tx' });
    expect(calls[0].init.headers.authorization).toBe('Bearer t');
    expect(calls.map((c) => new URL(c.url).pathname)).toEqual([
      '/trigger/v2/vault',
      '/trigger/v2/vault/register',
      '/trigger/v2/deposit/craft',
      '/trigger/v2/deposit/craft',
    ]);
  });

  it('maps 401 to auth_failed', async () => {
    const trigger = createJupiterTrigger({
      config,
      fetchImpl: async () => jsonResponse({ error: 'Unauthorized' }, 401),
      gate: noWait,
    });
    await expect(trigger.history('t')).rejects.toMatchObject({ code: 'auth_failed' });
  });
});
