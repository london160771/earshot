import { act, fireEvent, render, screen } from '@testing-library/react';
import axe from 'axe-core';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App.jsx';
import { KNOWN_TOKENS } from '../src/core/trade/config.js';
import { installFakeApi } from './fakeApi.js';
import { createFakeRecognition } from './fakeSpeech.js';

const SOL_MINT = KNOWN_TOKENS.sol.mint;
const USDC_MINT = KNOWN_TOKENS.usdc.mint;
const PEPE_A = 'B5WTLaRwaUQpKk7ir1wniNB6m5o8GgMrimhKMYan2R6B';
const PEPE_B = '3tS6fbLh2P8tzxXuqCiHZpZhsxJpmrR3Xb9psmypnp69';
const WALLET = {
  address: 'x',
  isDemo: true,
  asOf: '2026-12-10T12:00:00Z',
  pricing: 'ok',
  totalUsd: 150,
  pricedCount: 1,
  holdings: [
    {
      mint: SOL_MINT,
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
  priceSource: 'CoinGecko',
};
const QUOTE = {
  requestId: 'r1',
  readOnly: true,
  transaction: null,
  tokenIn: { mint: SOL_MINT, symbol: 'SOL', decimals: 9 },
  tokenOut: { mint: USDC_MINT, symbol: 'USDC', decimals: 6 },
  amountIn: '100000000',
  amountOut: '15025000',
  minAmountOut: '14960000',
  inValueUsd: 15.03,
  priceImpactPct: 0.07,
  highPriceImpact: false,
  feeBps: 2,
  slippageBps: 43,
  networkFeeLamports: null,
};
const INSUFFICIENT = {
  code: 'insufficient_balance',
  message: 'You only have 1 SOL. Nothing was sent.',
  retryable: false,
  nextAction: 'Say a smaller amount.',
};

const settle = (ms = 80) => act(() => new Promise((r) => setTimeout(r, ms)));
const heard = () =>
  `${screen.getByTestId('live-polite').textContent} ${screen.getByTestId('live-assertive').textContent}`;

function renderAt(path) {
  window.history.replaceState(null, '', path);
  return render(<App />);
}

function swapApi(overrides = {}) {
  return installFakeApi({
    'GET /v1/wallet/demo': () => [200, WALLET],
    'POST /v1/swap/quote': () => [200, QUOTE],
    ...overrides,
  });
}

async function typeCommand(user, text) {
  const input = screen.getByLabelText('Say or type a command');
  await user.clear(input);
  await user.type(input, text);
  await user.click(screen.getByRole('button', { name: 'Run command' }));
  await settle();
}

const pressEnter = async () => {
  fireEvent.keyDown(document.body, { key: 'Enter' });
  await settle();
};

const clock = { now: 1_800_000_000_000 };
function freezeTime() {
  clock.now = 1_800_000_000_000;
  vi.spyOn(Date, 'now').mockImplementation(() => clock.now);
}

const quoteCalls = (api) => api.calls.filter((c) => c.path === '/v1/swap/quote');

afterEach(() => vi.restoreAllMocks());

describe('safe swap in Try it mode (PRD §18 safety lab)', () => {
  it('reads back a real quote for the demo wallet with base units, never a float', async () => {
    const api = swapApi();
    const user = userEvent.setup();
    renderAt('/try');
    await typeCommand(user, 'swap 0.1 SOL to USDC');
    expect(quoteCalls(api)[0].body).toEqual({
      mintIn: SOL_MINT,
      mintOut: USDC_MINT,
      amountIn: '100000000',
      address: 'demo',
    });
    expect(heard()).toContain('Swap 0.1 SOL, worth about $15.03, for about 15.03 USDC.');
    expect(screen.getByText('0.1 SOL')).toBeTruthy();
  });

  it('lab 1: blocks a swap larger than the balance', async () => {
    swapApi({ 'POST /v1/swap/quote': () => [400, INSUFFICIENT] });
    const user = userEvent.setup();
    renderAt('/try');
    await typeCommand(user, 'swap 10 SOL to USDC');
    expect(heard()).toContain('You only have 1 SOL. Nothing was sent.');
  });

  it('lab 2: one Enter still waits; two separate Enters end read-only with nothing signed', async () => {
    freezeTime();
    const api = swapApi();
    const user = userEvent.setup();
    renderAt('/try');
    await typeCommand(user, 'swap 0.1 SOL to USDC');
    clock.now += 2000;
    await pressEnter();
    expect(heard()).toContain('Press Enter again, or say confirm again, to go ahead.');
    expect(screen.getByRole('button', { name: 'Confirm (2 of 2)' })).toBeTruthy();
    clock.now += 2000;
    await pressEnter();
    expect(heard()).toContain('this is Try it mode, so nothing can be signed. Nothing was sent.');
    expect(api.calls.some((c) => c.path === '/v1/swap/execute')).toBe(false);
  });

  it('lab 3: confirming over 2 minutes after the read-back gets and reads a new quote', async () => {
    freezeTime();
    const api = swapApi();
    const user = userEvent.setup();
    renderAt('/try');
    await typeCommand(user, 'swap 0.1 SOL to USDC');
    clock.now += 121_000;
    await pressEnter();
    expect(quoteCalls(api)).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Confirm (1 of 2)' })).toBeTruthy();
  });

  it('lab 4: a low-confidence spoken amount is asked again, never quoted', async () => {
    const api = swapApi();
    const { FakeRecognition } = createFakeRecognition({
      transcript: 'swap fifteen SOL to USDC',
      confidence: 0.5,
    });
    vi.stubGlobal('webkitSpeechRecognition', FakeRecognition);
    const user = userEvent.setup();
    renderAt('/try');
    await user.click(screen.getByRole('button', { name: 'Speak a command' }));
    await settle();
    expect(heard()).toContain("I heard 15 SOL. I'm not sure. Please say the amount again.");
    expect(quoteCalls(api)).toHaveLength(0);
  });

  it('lab 5: an ambiguous token reads the options and waits for a choice', async () => {
    const api = swapApi({
      'GET /v1/tokens/search': () => [
        200,
        {
          status: 'many',
          token: null,
          candidates: [
            { mint: PEPE_A, symbol: 'PEPE', name: 'Pepe A', liquidityUsd: 148000 },
            { mint: PEPE_B, symbol: 'PEPE', name: 'Pepe B', liquidityUsd: 12000 },
          ],
        },
      ],
    });
    const user = userEvent.setup();
    renderAt('/try');
    await typeCommand(user, 'swap 0.1 SOL to PEPE');
    expect(heard()).toContain('I found 2 tokens called pepe');
    const searchUrl = api.fetchMock.mock.calls
      .map(([url]) => url)
      .find((u) => u.includes('/v1/tokens/search'));
    expect(searchUrl).toContain('purpose=trade');
    expect(heard()).toContain('Say choose and a number, or say cancel.');
    expect(quoteCalls(api)).toHaveLength(0);
    await typeCommand(user, 'choose 2');
    expect(quoteCalls(api)[0].body.mintOut).toBe(PEPE_B);
  });

  it('lab 7: Escape mid-flow cancels and nothing is sent', async () => {
    swapApi();
    const user = userEvent.setup();
    renderAt('/try');
    await typeCommand(user, 'swap 0.1 SOL to USDC');
    fireEvent.keyDown(document.body, { key: 'Escape' });
    await settle();
    expect(heard()).toContain('Cancelled. Nothing was sent.');
    expect(screen.queryByRole('button', { name: /Confirm/ })).toBeNull();
  });

  it('has no serious axe issues with a read-back on screen', async () => {
    swapApi();
    const user = userEvent.setup();
    renderAt('/try');
    await typeCommand(user, 'swap 0.1 SOL to USDC');
    const result = await axe.run(document.body, {
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(
      result.violations.filter((v) => ['critical', 'serious'].includes(v.impact)).map((v) => v.id),
    ).toEqual([]);
  });
});
