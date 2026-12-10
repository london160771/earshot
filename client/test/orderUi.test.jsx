import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getWallets } from '@wallet-standard/app';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App.jsx';
import { KNOWN_TOKENS } from '../src/core/trade/config.js';
import { bytesToBase64 } from '../src/core/trade/base64.js';
import { encodeBase58 } from '../src/core/base58.js';
import { installFakeApi } from './fakeApi.js';
import { SIGNED, TEST_ADDRESS, createSigningWallet } from './fakeSigningWallet.js';

const WIF = 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm';
const USDC = KNOWN_TOKENS.usdc.mint;
const DEPOSIT = bytesToBase64(Uint8Array.from([1, ...new Array(64).fill(0), 128, 5]));
const holding = (mint, symbol, amount, decimals, priceUsd, native = false) => ({
  mint,
  native,
  symbol,
  name: symbol,
  amount,
  decimals,
  uiAmount: '0',
  priceUsd,
  change24hPct: 0,
  priceAgeSeconds: 1,
  valueUsd: 1,
});
const WALLET = {
  address: TEST_ADDRESS,
  isDemo: false,
  asOf: '2026-12-10T12:00:00Z',
  pricing: 'ok',
  totalUsd: 1,
  pricedCount: 3,
  holdings: [
    holding(KNOWN_TOKENS.sol.mint, 'SOL', '1000000000', 9, 150, true),
    holding(WIF, '$WIF', '50000000', 6, 2.5),
    holding(USDC, 'USDC', '25000000', 6, 1),
  ],
};
const DRAFT = {
  requestId: 'dep-1',
  transaction: DEPOSIT,
  tokenIn: { mint: WIF, symbol: '$WIF', decimals: 6 },
  tokenOut: { mint: USDC, symbol: 'USDC', decimals: 6 },
  triggerToken: { mint: WIF, symbol: '$WIF', decimals: 6 },
  amountIn: '50000000',
  inValueUsd: 125,
  triggerPriceUsd: 3,
  triggerCondition: 'above',
  currentPriceUsd: 2.5,
  orderExpiresAt: '2027-01-09T12:00:00.000Z',
  quotedAt: '2026-12-10T12:00:00.000Z',
  expiresAt: '2026-12-10T12:00:30.000Z',
  highPriceImpact: false,
  readOnly: false,
};
const OPEN_ORDER = {
  id: 'o1',
  state: 'open',
  inputMint: WIF,
  outputMint: USDC,
  triggerMint: WIF,
  inputSymbol: '$WIF',
  outputSymbol: 'USDC',
  triggerSymbol: '$WIF',
  inputDecimals: 6,
  outputDecimals: 6,
  amountIn: '50000000',
  amountOut: null,
  triggerPriceUsd: 3,
  triggerCondition: 'above',
  createdAt: 1,
};
const AUTH_FAILED = {
  code: 'auth_failed',
  message: 'Jupiter needs a one-time login before limit orders.',
  retryable: true,
  nextAction: 'Sign the Jupiter login message in your wallet. It costs nothing.',
};

const unregisters = [];
afterEach(() => {
  while (unregisters.length) unregisters.pop()();
  vi.restoreAllMocks();
});

const settle = (ms = 80) => act(() => new Promise((r) => setTimeout(r, ms)));
const heard = () =>
  `${screen.getByTestId('live-polite').textContent} ${screen.getByTestId('live-assertive').textContent}`;
const clock = { now: 0 };
const pathCalls = (api, method, path) =>
  api.calls.filter((c) => c.method === method && c.path === path);

function ordersApi(routes) {
  let signedIn = false;
  return installFakeApi({
    'POST /v1/auth/challenge': () => [200, { nonce: 'n', message: 'm', expiresAt: '2030-01-01' }],
    'POST /v1/auth/verify': () => {
      signedIn = true;
      return [200, { wallet: TEST_ADDRESS }];
    },
    'GET /v1/me/profile': () =>
      signedIn
        ? [
            200,
            {
              wallet: TEST_ADDRESS,
              speechMode: 'screen-reader',
              voiceRate: 1,
              alertThresholdPct: 3,
            },
          ]
        : [401, { code: 'not_signed_in', message: 'x', retryable: false, nextAction: '' }],
    'GET /v1/me/watchlist': () => [200, { items: [] }],
    [`GET /v1/wallet/${TEST_ADDRESS}`]: () => [200, WALLET],
    ...routes,
  });
}

async function signedInAt(path, routes) {
  clock.now = 1_800_000_000_000;
  vi.spyOn(Date, 'now').mockImplementation(() => clock.now);
  const fake = createSigningWallet();
  unregisters.push(getWallets().register(fake.wallet));
  const api = ordersApi(routes);
  const user = userEvent.setup();
  window.history.replaceState(null, '', path);
  render(<App />);
  await settle();
  await user.keyboard('k');
  await settle();
  return { fake, api, user };
}

async function typeCommand(user, text) {
  const input = screen.getByLabelText('Say or type a command');
  await user.clear(input);
  await user.type(input, text);
  await user.click(screen.getByRole('button', { name: 'Run command' }));
  await settle();
}

async function confirm() {
  clock.now += 1500;
  fireEvent.keyDown(document.body, { key: 'Enter' });
  await settle();
}

describe('voice limit orders (F10)', () => {
  it('safety lab 6: a $2 order is refused before any Jupiter login or signing', async () => {
    const { api, user, fake } = await signedInAt('/trade', {
      'POST /v1/me/orders': () => [
        400,
        {
          code: 'order_below_minimum',
          message: "That order is worth about $2.00. Jupiter's minimum is $10.",
          retryable: false,
          nextAction: 'Increase the amount.',
        },
      ],
    });
    await typeCommand(user, 'buy 2 dollars of SOL if it drops to 120');
    expect(heard()).toContain("That order is worth about $2.00. Jupiter's minimum is $10.");
    expect(pathCalls(api, 'POST', '/v1/me/orders')[0].body).toEqual({
      mintIn: USDC,
      mintOut: KNOWN_TOKENS.sol.mint,
      amountIn: '2000000',
      triggerMint: KNOWN_TOKENS.sol.mint,
      triggerPriceUsd: 120,
    });
    expect(pathCalls(api, 'POST', '/v1/me/orders/auth')).toHaveLength(0);
    expect(fake.signTransaction).not.toHaveBeenCalled();
  });

  it('logs in to Jupiter once, reads back, needs two confirms, then signs the deposit', async () => {
    let loggedIn = false;
    const { api, user, fake } = await signedInAt('/trade', {
      'POST /v1/me/orders/auth': (init) => {
        const body = JSON.parse(init.body);
        if (body.signature) {
          loggedIn = true;
          return [200, { authenticated: true }];
        }
        return [200, { authenticated: false, challenge: 'Sign this message for Jupiter' }];
      },
      'POST /v1/me/orders': (init) => {
        if (!loggedIn) return [401, AUTH_FAILED];
        const body = JSON.parse(init.body);
        return body.signedTransaction
          ? [200, { id: 'order-1', txSignature: 'depositSig' }]
          : [200, DRAFT];
      },
    });
    await typeCommand(user, 'sell my WIF if it hits 3 dollars');
    expect(new TextDecoder().decode(fake.signMessage.mock.calls.at(-1)[0].message)).toBe(
      'Sign this message for Jupiter',
    );
    expect(pathCalls(api, 'POST', '/v1/me/orders/auth')[1].body).toEqual({
      signature: encodeBase58(new Uint8Array(64).fill(7)),
    });
    expect(heard()).toContain(
      'Limit order: swap 50 WIF, worth about $125.00, for USDC when WIF rises to $3.00. WIF is $2.50 now. The order lasts 30 days.',
    );
    await confirm();
    expect(fake.signTransaction).not.toHaveBeenCalled();
    await confirm();
    expect(fake.signTransaction).toHaveBeenCalledTimes(1);
    const create = pathCalls(api, 'POST', '/v1/me/orders').at(-1).body;
    expect(create).toEqual({ requestId: 'dep-1', signedTransaction: bytesToBase64(SIGNED) });
    expect(heard()).toContain('Order placed.');
  });

  it('reads open orders and announces a fill', async () => {
    let reads = 0;
    const { user } = await signedInAt('/trade', {
      'GET /v1/me/orders': () => {
        reads += 1;
        const state =
          reads === 1 ? OPEN_ORDER : { ...OPEN_ORDER, state: 'filled', amountOut: '150000000' };
        return [200, { orders: [state] }];
      },
    });
    await typeCommand(user, 'read my orders');
    expect(reads).toBeGreaterThanOrEqual(1);
    await settle(150);
    expect(heard()).toContain('Limit order filled: 50 WIF swapped for 150 USDC.');
  });

  it('cancels an order by number after two confirmations and a signed withdrawal', async () => {
    const withdraw = bytesToBase64(Uint8Array.from([1, ...new Array(64).fill(0), 128, 9]));
    const { api, user, fake } = await signedInAt('/trade', {
      'GET /v1/me/orders': () => [200, { orders: [OPEN_ORDER] }],
      'DELETE /v1/me/orders': (init) =>
        init.body
          ? [200, { id: 'o1', txSignature: 'withdrawSig' }]
          : [200, { id: 'o1', transaction: withdraw, cancelRequestId: 'can-1' }],
    });
    await typeCommand(user, 'cancel order 3');
    expect(heard()).toContain(
      'You have 1 open limit order. Say cancel order and a number from 1 to 1.',
    );
    await typeCommand(user, 'cancel order 1');
    expect(heard()).toContain('Cancel order 1: swap 50 WIF for USDC when WIF rises to $3.00.');
    await confirm();
    expect(pathCalls(api, 'DELETE', '/v1/me/orders')).toHaveLength(0);
    await confirm();
    expect(fake.signTransaction.mock.calls[0][0].transaction).toEqual(
      Uint8Array.from([1, ...new Array(64).fill(0), 128, 9]),
    );
    expect(pathCalls(api, 'DELETE', '/v1/me/orders')[1].body).toEqual({
      cancelRequestId: 'can-1',
      signedTransaction: bytesToBase64(SIGNED),
    });
    expect(heard()).toContain('Order 1 cancelled.');
  });

  it('refuses limit orders in Try it mode', async () => {
    installFakeApi({});
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/try');
    render(<App />);
    await typeCommand(user, 'sell my WIF if it hits 3 dollars');
    expect(heard()).toContain('Limit orders need your own signed-in wallet.');
  });
});
