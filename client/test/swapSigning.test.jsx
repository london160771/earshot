import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getWallets } from '@wallet-standard/app';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App.jsx';
import { KNOWN_TOKENS } from '../src/core/trade/config.js';
import { bytesToBase64 } from '../src/core/trade/base64.js';
import { installFakeApi } from './fakeApi.js';
import { SIGNED, TEST_ADDRESS as ADDRESS, createSigningWallet } from './fakeSigningWallet.js';

const UNSIGNED = Uint8Array.from([1, ...new Array(64).fill(0), 128, 1, 2, 3]);
const QUOTE = {
  requestId: 'r1',
  readOnly: false,
  transaction: bytesToBase64(UNSIGNED),
  tokenIn: { mint: KNOWN_TOKENS.sol.mint, symbol: 'SOL', decimals: 9 },
  tokenOut: { mint: KNOWN_TOKENS.usdc.mint, symbol: 'USDC', decimals: 6 },
  amountIn: '100000000',
  amountOut: '15025000',
  minAmountOut: '14960000',
  inValueUsd: 15.03,
  priceImpactPct: 0.07,
  highPriceImpact: false,
  feeBps: 2,
  slippageBps: 43,
  networkFeeLamports: '9581',
};
const WALLET = {
  address: ADDRESS,
  isDemo: false,
  asOf: '2026-12-10T12:00:00Z',
  pricing: 'ok',
  totalUsd: 150,
  pricedCount: 1,
  holdings: [
    {
      mint: KNOWN_TOKENS.sol.mint,
      native: true,
      symbol: 'SOL',
      name: 'Solana',
      amount: '1000000000',
      decimals: 9,
      uiAmount: '1',
      priceUsd: 150,
      change24hPct: 1,
      priceAgeSeconds: 5,
      valueUsd: 150,
    },
  ],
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

function signedInApi({ quote = QUOTE, execute } = {}) {
  let signedIn = false;
  return installFakeApi({
    'POST /v1/auth/challenge': () => [
      200,
      { nonce: 'n', message: 'm', expiresAt: '2030-01-01T00:00:00Z' },
    ],
    'POST /v1/auth/verify': () => {
      signedIn = true;
      return [200, { wallet: ADDRESS }];
    },
    'GET /v1/me/profile': () =>
      signedIn
        ? [
            200,
            { wallet: ADDRESS, speechMode: 'screen-reader', voiceRate: 1, alertThresholdPct: 3 },
          ]
        : [401, { code: 'not_signed_in', message: 'x', retryable: false, nextAction: '' }],
    'GET /v1/me/watchlist': () => [200, { items: [] }],
    [`GET /v1/wallet/${ADDRESS}`]: () => [200, WALLET],
    'POST /v1/swap/quote': () => [200, typeof quote === 'function' ? quote() : quote],
    'POST /v1/swap/execute': () =>
      execute ?? [200, { status: 'success', signature: 'SIGabcdefWXYZ', amountOut: '15020000' }],
  });
}

async function startSwap(walletOptions, apiOptions) {
  clock.now = 1_800_000_000_000;
  vi.spyOn(Date, 'now').mockImplementation(() => clock.now);
  const fake = createSigningWallet(walletOptions);
  unregisters.push(getWallets().register(fake.wallet));
  const api = signedInApi(apiOptions);
  const user = userEvent.setup();
  window.history.replaceState(null, '', '/trade');
  render(<App />);
  await settle();
  await user.keyboard('k');
  await settle();
  await user.type(screen.getByLabelText('Say or type a command'), 'swap 0.1 SOL to USDC');
  await user.click(screen.getByRole('button', { name: 'Run command' }));
  await settle();
  return { fake, api };
}

async function confirm() {
  clock.now += 1500;
  fireEvent.keyDown(document.body, { key: 'Enter' });
  await settle();
}

const executeCalls = (api) => api.calls.filter((c) => c.path === '/v1/swap/execute');

describe('signed-in swap (F6, INV-2)', () => {
  it('asks the wallet to sign only after the read-back and two confirmations', async () => {
    const { fake, api } = await startSwap();
    expect(heard()).toContain('Swap 0.1 SOL, worth about $15.03');
    expect(api.calls.find((c) => c.path === '/v1/swap/quote').body.address).toBeUndefined();
    await confirm();
    expect(fake.signTransaction).not.toHaveBeenCalled();
    await confirm();
    expect(fake.signTransaction).toHaveBeenCalledTimes(1);
    expect(fake.signTransaction.mock.calls[0][0].transaction).toEqual(UNSIGNED);
    expect(executeCalls(api)[0].body).toEqual({
      requestId: 'r1',
      signedTransaction: bytesToBase64(SIGNED),
    });
    expect(heard()).toContain(
      'Done. You swapped 0.1 SOL and received 15.02 USDC. Transaction SIGa … WXYZ.',
    );
    const link = screen.getByRole('link', { name: /View on Solscan: transaction SIGa … WXYZ/ });
    expect(link.textContent).toBe('View on Solscan');
    expect(link.getAttribute('href')).toBe('https://solscan.io/tx/SIGabcdefWXYZ');
  });

  it('checks a fresh price on the last confirm and signs that quote', async () => {
    const FRESH = Uint8Array.from([1, ...new Array(64).fill(0), 128, 9, 9, 9]);
    const quotes = [QUOTE, { ...QUOTE, requestId: 'r2', transaction: bytesToBase64(FRESH) }];
    const { fake, api } = await startSwap({}, { quote: () => quotes.shift() });
    clock.now += 90_000;
    await confirm();
    await confirm();
    expect(api.calls.filter((c) => c.path === '/v1/swap/quote')).toHaveLength(2);
    expect(fake.signTransaction.mock.calls[0][0].transaction).toEqual(FRESH);
    expect(executeCalls(api)[0].body.requestId).toBe('r2');
  });

  it('reads the deal again when the fresh price is worse than heard', async () => {
    const worse = { ...QUOTE, requestId: 'r2', amountOut: '14800000', minAmountOut: '14700000' };
    const quotes = [QUOTE, worse, worse];
    const { fake } = await startSwap({}, { quote: () => quotes.shift() });
    await confirm();
    await confirm();
    expect(fake.signTransaction).not.toHaveBeenCalled();
    expect(heard()).toContain('The price moved since you heard it. Here is the new quote.');
    expect(screen.getByText(/You get at least/).nextSibling.textContent).toContain('14.7');
    await confirm();
    await confirm();
    expect(fake.signTransaction).toHaveBeenCalledTimes(1);
  });

  it('needs a third confirmation for high price impact', async () => {
    const { fake } = await startSwap(
      {},
      { quote: { ...QUOTE, priceImpactPct: 8, highPriceImpact: true } },
    );
    expect(heard()).toContain('Warning: price impact is over 5 percent.');
    await confirm();
    await confirm();
    expect(heard()).toContain('Confirm a third time to go ahead, or cancel.');
    expect(fake.signTransaction).not.toHaveBeenCalled();
    await confirm();
    expect(fake.signTransaction).toHaveBeenCalledTimes(1);
  });

  it('announces a wallet rejection and sends nothing', async () => {
    const { api } = await startSwap({ reject: true });
    await confirm();
    await confirm();
    expect(heard()).toContain('Your wallet rejected the request. Nothing was sent.');
    expect(executeCalls(api)).toHaveLength(0);
  });

  it('announces a failed landing with its error code sentence', async () => {
    await startSwap(
      {},
      {
        execute: [
          502,
          {
            code: 'swap_failed',
            message: 'The swap did not go through. Jupiter code -1000.',
            retryable: true,
            nextAction: 'Hear the details, then try again.',
          },
        ],
      },
    );
    await confirm();
    await confirm();
    expect(heard()).toContain('The swap did not go through. Jupiter code -1000.');
  });

  it('says the result is unknown when the execute call cannot be read', async () => {
    await startSwap({}, { execute: [500, null] });
    await confirm();
    await confirm();
    expect(heard()).toContain(
      'I could not confirm whether the swap landed. Check your wallet history before trying again.',
    );
    expect(heard()).not.toContain('Nothing was sent');
  });
});
