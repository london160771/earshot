import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App.jsx';
import { parseCommand } from '../src/core/parser/parseCommand.js';
import {
  RWA_TEXT,
  assetText,
  gapText,
  listAnnouncement,
  speakLargeUsd,
} from '../src/core/rwa/rwaText.js';
import { installFakeApi } from './fakeApi.js';

const NVDA = 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh';
const settle = () => act(() => new Promise((r) => setTimeout(r, 80)));

const asset = (overrides = {}) => ({
  mint: NVDA,
  name: 'NVIDIA',
  symbol: 'NVDAx',
  kind: 'stock',
  issuer: 'xStocks',
  imageUrl: null,
  priceUsd: 128.37,
  change24hPct: 2.79,
  referenceUsd: 128.05,
  gapPct: 0.25,
  gapWarning: false,
  liquidityUsd: 4_023_068,
  volume24hUsd: 3_980_348,
  risks: [],
  ...overrides,
});

const list = (assets = [asset()], usMarketOpen = false) => ({
  asOf: '2026-12-12T17:00:00.000Z',
  usMarketOpen,
  assets,
});

describe('stocks and real-world assets text (F14)', () => {
  it('names the reference honestly and fails closed', () => {
    expect(gapText(asset())).toBe('0.3 percent above the average tokenized price');
    expect(gapText(asset({ gapPct: -3.94 }))).toBe('3.9 percent below the average tokenized price');
    expect(gapText(asset({ gapPct: 0.01 }))).toBe('in line with the average tokenized price');
    expect(gapText(asset({ gapPct: null }))).toBe('Average tokenized price unavailable');
  });

  it('says price, gap, liquidity, volume and the biggest pool', () => {
    expect(
      assetText(asset(), {
        topPool: { name: 'NVDAx / USDC', dex: 'raydium-clmm', reserveUsd: 2_360_751 },
      }),
    ).toBe(
      'NVIDIA, NVDAx by xStocks: $128.37, up 2.8 percent today. 0.3 percent above the average tokenized price. Liquidity about 4 million dollars. 24-hour volume 4 million dollars. Biggest pool: NVDAx / USDC on raydium clmm, about 2.4 million dollars.',
    );
  });

  it('warns about thin or off-reference tokens and unknown prices', () => {
    const text = assetText(
      asset({
        priceUsd: null,
        change24hPct: null,
        volume24hUsd: null,
        gapPct: 3.9,
        gapWarning: true,
        liquidityUsd: 1628,
        risks: ['liquidity_low'],
      }),
    );
    expect(text).toContain('NVDAx by xStocks: price unavailable.');
    expect(text).toContain('Liquidity about 2 thousand dollars.');
    expect(text).toContain(
      'Warning: this token trades 3.9 percent above the average tokenized price.',
    );
    expect(text).toContain('Warning: very little liquidity.');
    expect(speakLargeUsd(450)).toBe('$450.00');
  });

  it('adds the market closed note only for stocks and funds', () => {
    expect(listAnnouncement(list())).toContain(RWA_TEXT.marketClosed);
    expect(listAnnouncement(list([asset()], true))).not.toContain(RWA_TEXT.marketClosed);
    expect(listAnnouncement(list([asset({ kind: 'treasury' })]))).not.toContain(
      RWA_TEXT.marketClosed,
    );
    expect(listAnnouncement(list())).toMatch(/^1 stocks and real-world assets on Solana\./);
    expect(listAnnouncement(list())).toMatch(/Data by CoinGecko\.$/);
  });
});

describe('stocks voice commands (F14)', () => {
  it.each([
    ['stocks', 'rwa.list', {}],
    ['read the stocks list', 'rwa.list', {}],
    ['real world assets', 'rwa.list', {}],
    ['check NVIDIA', 'rwa.check', { token: 'nvidia' }],
    ['tell me about gold', 'rwa.check', { token: 'gold' }],
    ['how is Tesla', 'rwa.check', { token: 'tesla' }],
  ])('%s → %s', (text, intent, slots) => {
    expect(parseCommand(text)).toEqual({ status: 'ok', intent, slots });
  });

  it('keeps wallet and trade phrases on their own intents', () => {
    expect(parseCommand('check my wallet').intent).toBe('wallet.read');
    expect(parseCommand('buy 5 dollars of NVIDIA').slots).toEqual({
      amount: { kind: 'usd', value: '5' },
      from: null,
      to: 'nvidia',
    });
    expect(parseCommand('play Tesla week').intent).toBe('chart.play');
  });
});

describe('Markets screen', () => {
  it('lists assets with buy buttons, asks for an amount, and has no serious axe issues', async () => {
    installFakeApi({ 'GET /v1/rwa': () => [200, list()] });
    window.history.replaceState(null, '', '/markets');
    render(<App />);
    const user = userEvent.setup();
    await settle();
    expect(screen.getByRole('heading', { level: 1, name: 'Markets' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Swap or limit order' })).toBeTruthy();
    await user.clear(screen.getByLabelText('Amount to buy, in dollars'));
    await user.click(screen.getByRole('button', { name: 'Buy NVIDIA' }));
    await settle();
    expect(screen.getByTestId('live-polite').textContent).toContain(
      'Type an amount in dollars first',
    );
    const result = await axe.run(document.body, {
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(
      result.violations.filter((v) => ['critical', 'serious'].includes(v.impact)).map((v) => v.id),
    ).toEqual([]);
  });
});

describe('stocks panel in the app (F14)', () => {
  function renderTry(routes = {}) {
    const fake = installFakeApi({
      'GET /v1/rwa': () => [
        200,
        list([
          asset(),
          asset({
            mint: 'USDYmint',
            name: 'US Treasuries (USDY)',
            symbol: 'USDY',
            kind: 'treasury',
            issuer: 'Ondo',
            gapPct: null,
          }),
        ]),
      ],
      [`GET /v1/rwa/${NVDA}`]: () => [
        200,
        {
          ...list(),
          asset: asset(),
          topPool: { name: 'NVDAx / USDC', dex: 'raydium-clmm', reserveUsd: 2e6 },
        },
      ],
      'GET /v1/tokens/search': () => [
        200,
        { status: 'one', token: { mint: NVDA, symbol: 'NVDAx', name: 'NVIDIA' }, candidates: [] },
      ],
      ...routes,
    });
    window.history.replaceState(null, '', '/try');
    render(<App />);
    return fake;
  }

  it('shows each asset with its gap and liquidity and reads one with the disclosure once', async () => {
    renderTry();
    const user = userEvent.setup();
    await settle();
    const table = screen.getByRole('table', { name: /Solana tokens/ });
    expect(table.textContent).toContain('0.3 percent above the average tokenized price');
    expect(table.textContent).toContain('Average tokenized price unavailable');
    expect(screen.getByText(RWA_TEXT.marketClosed)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Hear NVIDIA' }));
    await settle();
    const said = screen.getByTestId('live-polite').textContent;
    expect(said).toContain('Biggest pool: NVDAx / USDC on raydium clmm');
    expect(said).toContain(RWA_TEXT.disclosure);
    await user.click(screen.getByRole('button', { name: 'Hear the list' }));
    await settle();
    expect(screen.getByTestId('live-polite').textContent).not.toContain(RWA_TEXT.disclosure);
  });

  it('answers check by voice and refuses names outside the list', async () => {
    renderTry({
      'GET /v1/tokens/search': () => [
        200,
        { status: 'one', token: { mint: 'BonkMint', symbol: 'BONK' }, candidates: [] },
      ],
    });
    const user = userEvent.setup();
    await settle();
    await user.type(screen.getByLabelText(/Say or type a command/i), 'check bonk{Enter}');
    await settle();
    expect(screen.getByTestId('live-polite').textContent).toContain(`BONK ${RWA_TEXT.notListed}`);
  });

  it('has no serious axe issues', async () => {
    renderTry();
    await settle();
    const result = await axe.run(document.body, {
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(
      result.violations.filter((v) => ['critical', 'serious'].includes(v.impact)).map((v) => v.id),
    ).toEqual([]);
  });
});
