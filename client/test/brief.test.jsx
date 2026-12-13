import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getWallets } from '@wallet-standard/app';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App.jsx';
import { MAX_BRIEF_WORDS, buildBrief, localDay, wordCount } from '../src/core/brief/briefText.js';
import { installFakeApi } from './fakeApi.js';
import { TEST_ADDRESS, createSigningWallet } from './fakeSigningWallet.js';

const holding = (symbol, change24hPct) => ({ mint: symbol, symbol, change24hPct });
const WALLET = {
  pricing: 'ok',
  totalUsd: 1234.5,
  holdings: [holding('SOL', 1.2), holding('BONK', -8.04), holding('KIMCHI', null)],
};
const MOVERS = [
  { name: 'AAA', change: 120 },
  { name: 'BBB', change: -40 },
  { name: 'CCC', change: 15 },
  { name: 'DDD', change: 300 },
];

describe('Morning Earful text (F7)', () => {
  it('covers wallet change since the last brief, watchlist, top 3 movers and streak', () => {
    const text = buildBrief({
      day: '2026-12-10',
      wallet: WALLET,
      lastBrief: { date: '2026-12-09', totalUsd: 1200 },
      watchMoves: [
        { name: 'WIF', change: 4.2 },
        { name: 'JUP', change: -2 },
        { name: 'PYTH', change: null },
      ],
      movers: MOVERS,
      streak: { days: 3 },
      signedIn: true,
    });
    expect(text).toBe(
      'Your Morning Earful for Thursday, December 10. Your wallet is worth $1,235. That is up $34.50 since your last brief on Wednesday. Biggest move: BONK, down 8 percent today. Watchlist: WIF up 4.2 percent and JUP down 2 percent. Top Solana movers today: DDD up 300 percent, AAA up 120 percent and BBB down 40 percent. Streak: 3 days in a row. Prices from CoinGecko.',
    );
    expect(wordCount(text)).toBeLessThanOrEqual(MAX_BRIEF_WORDS);
  });

  it('adds the two biggest stock and real-world asset moves', () => {
    const text = buildBrief({
      day: '2026-12-10',
      wallet: null,
      watchMoves: [],
      movers: [],
      assets: [
        { name: 'NVIDIA', change: 0.8 },
        { name: 'Gold', change: -1.5 },
        { name: 'Tesla', change: 0.1 },
        { name: 'USDY', change: null },
      ],
      signedIn: false,
    });
    expect(text).toContain(
      'Stocks and real-world assets: Gold down 1.5 percent and NVIDIA up 0.8 percent.',
    );
  });

  it('stays honest when data is missing and for visitors', () => {
    const text = buildBrief({
      day: '2026-12-10',
      wallet: { pricing: 'unavailable', totalUsd: 0, holdings: [] },
      lastBrief: null,
      watchMoves: [],
      movers: null,
      streak: null,
      signedIn: false,
    });
    expect(text).toBe(
      'Your Morning Earful for Thursday, December 10. Wallet prices are unavailable right now. Market movers are unavailable right now. Sign in to keep a daily streak. Prices from CoinGecko.',
    );
    expect(
      buildBrief({
        day: '2026-12-10',
        wallet: WALLET,
        watchMoves: [],
        movers: [],
        streak: { days: 1 },
        signedIn: true,
        lastBrief: null,
      }),
    ).toContain(
      'This is your first brief. Biggest move: BONK, down 8 percent today. Day 1 of your streak.',
    );
  });

  it('stays under 60 seconds even with long names everywhere', () => {
    const long = 'Extremely Long Token Name Number';
    const text = buildBrief({
      day: '2026-12-10',
      wallet: { ...WALLET, holdings: [holding(long, 5)] },
      lastBrief: { date: '2026-12-09', totalUsd: 1 },
      watchMoves: Array.from({ length: 16 }, (_, i) => ({ name: `${long} ${i}`, change: i })),
      movers: Array.from({ length: 10 }, (_, i) => ({ name: `${long} ${i}`, change: i })),
      streak: { days: 40 },
      signedIn: true,
    });
    expect(wordCount(text)).toBeLessThanOrEqual(MAX_BRIEF_WORDS);
  });

  it('uses the local calendar day', () => {
    expect(localDay(new Date(2026, 11, 10, 23, 30))).toBe('2026-12-10');
  });
});

describe('Morning Earful in the app', () => {
  it('B plays a brief from live data in Try it, with no streak calls', async () => {
    const api = installFakeApi({
      'GET /v1/wallet/demo': () => [200, { ...WALLET, address: 'x', isDemo: true, pricedCount: 2 }],
      'GET /v1/market/movers': () => [
        200,
        { movers: [{ mint: 'm', symbol: 'AAA', name: 'Aaa', change: { h24: 120 } }] },
      ],
    });
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/try');
    render(<App />);
    await user.keyboard('b');
    await act(() => new Promise((r) => setTimeout(r, 80)));
    const said = screen.getByTestId('live-polite').textContent;
    expect(said).toContain('Your wallet is worth $1,235.');
    expect(said).toContain('Top Solana movers today: AAA up 120 percent.');
    expect(said).toContain('Sign in to keep a daily streak.');
    expect(api.calls.some((c) => c.path === '/v1/me/brief')).toBe(false);
  });

  it('records the brief once and reads the streak for a signed-in user', async () => {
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
      [`GET /v1/wallet/${TEST_ADDRESS}`]: () => [200, { ...WALLET, address: TEST_ADDRESS }],
      'GET /v1/market/movers': () => [200, { movers: [] }],
      'GET /v1/me/brief': () => [
        200,
        {
          streak: { days: 2, playedToday: false },
          lastBrief: { date: '2026-12-09', totalUsd: 1300 },
        },
      ],
      'POST /v1/me/brief': () => [
        200,
        {
          streak: { days: 3, playedToday: true },
          lastBrief: { date: '2026-12-09', totalUsd: 1300 },
        },
      ],
    });
    const fake = createSigningWallet();
    const unregister = getWallets().register(fake.wallet);
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/');
    render(<App />);
    await act(() => new Promise((r) => setTimeout(r, 80)));
    await user.keyboard('k');
    await act(() => new Promise((r) => setTimeout(r, 80)));
    await user.keyboard('b');
    await act(() => new Promise((r) => setTimeout(r, 80)));
    unregister();
    const said = screen.getByTestId('live-polite').textContent;
    expect(said).toContain('down $65.50 since your last brief on Wednesday.');
    expect(said).toContain('Streak: 3 days in a row.');
    expect(api.calls.filter((c) => c.path === '/v1/me/brief' && c.method === 'POST')).toHaveLength(
      1,
    );
    expect(screen.getByText('Streak: 3 days')).toBeTruthy();
  });
});
