import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getWallets } from '@wallet-standard/app';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App.jsx';
import { installFakeApi } from './fakeApi.js';
import { TEST_ADDRESS, createSigningWallet } from './fakeSigningWallet.js';

const settle = () => act(() => new Promise((r) => setTimeout(r, 80)));
const holding = (symbol, valueUsd, change24hPct) => ({
  mint: `${symbol}mint`,
  symbol,
  valueUsd,
  change24hPct,
  uiAmount: '2',
});
const WALLET = {
  pricing: 'ok',
  totalUsd: 15,
  holdings: [holding('SOL', 10, -3), holding('JUP', 5, 4)],
};
const chartOf = (open, close) => () => [
  200,
  {
    range: 'week',
    points: [
      { o: open, h: open, l: open, c: open },
      { o: close, h: close, l: close, c: close },
    ],
  },
];

async function ask(user, text) {
  await user.clear(screen.getByLabelText('Say or type a command'));
  await user.type(screen.getByLabelText('Say or type a command'), `${text}{Enter}`);
  await settle();
  return screen.getByTestId('live-polite').textContent;
}

describe('Ask your wallet (F12) in the app', () => {
  it('answers fixed questions from the Try it wallet and lists the questions otherwise', async () => {
    installFakeApi({
      'GET /v1/wallet/demo': () => [200, { ...WALLET, address: 'x', isDemo: true, pricedCount: 2 }],
      'GET /v1/chart/SOLmint': chartOf(100, 120),
      'GET /v1/chart/JUPmint': chartOf(100, 90),
    });
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/try');
    render(<App />);
    expect(await ask(user, "what's my best token today")).toBe(
      'Your best token today is JUP, up 4 percent.',
    );
    expect(await ask(user, "what's my best token this week")).toBe(
      'Your best token this week is SOL, up 20 percent.',
    );
    expect(await ask(user, 'what is my biggest holding')).toBe(
      'Your biggest holding is 2 SOL, worth about $10.00.',
    );
    expect(await ask(user, 'what did I swap yesterday')).toMatch(/^Try it is read-only/);
    expect(await ask(user, 'what is the weather')).toMatch(/^I can answer:/);
  });

  it("reads the signed-in user's own swaps from Earshot history", async () => {
    let signedIn = false;
    const api = installFakeApi({
      'POST /v1/auth/challenge': () => [200, { nonce: 'n', message: 'm', expiresAt: '2030' }],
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
      'GET /v1/me/swaps': () => [
        200,
        {
          swaps: [
            {
              signature: 's',
              mintIn: 'a',
              symbolIn: 'SOL',
              decimalsIn: 9,
              amountIn: '20000000',
              mintOut: 'b',
              symbolOut: 'USDC',
              decimalsOut: 6,
              amountOut: '3000000',
              at: '2027-01-14T10:00:00.000Z',
            },
          ],
        },
      ],
    });
    const fake = createSigningWallet();
    const unregister = getWallets().register(fake.wallet);
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/');
    render(<App />);
    await settle();
    expect(await ask(user, 'what did I swap yesterday')).toMatch(/^Sign in with your wallet/);
    act(() => document.activeElement.blur());
    await user.keyboard('k');
    await settle();
    expect(await ask(user, 'what did I swap yesterday')).toBe(
      'Yesterday you made one swap through Earshot: 0.02 SOL for 3 USDC.',
    );
    unregister();
    expect(api.calls.filter((c) => c.path === '/v1/me/swaps')).toHaveLength(1);
  });
});
