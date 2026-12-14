import { describe, expect, it } from 'vitest';
import { speakAmount, speakMove, speakUsd, tokenName } from '../src/core/summary/speakable.js';
import { buildWalletSummary } from '../src/core/summary/walletSummary.js';

function holding(overrides) {
  return {
    mint: 'MintAAAA1111',
    native: false,
    symbol: 'TKN',
    name: 'Token',
    uiAmount: '1',
    priceUsd: 1,
    change24hPct: 0,
    priceAgeSeconds: 10,
    valueUsd: 1,
    ...overrides,
  };
}

const WALLET = {
  isDemo: false,
  pricing: 'ok',
  totalUsd: 5160.03,
  holdings: [
    holding({ symbol: 'TSLAx', valueUsd: 5010, change24hPct: 0.4 }),
    holding({ symbol: 'SOL', valueUsd: 150, change24hPct: -1.5 }),
    holding({ symbol: 'Bonk', valueUsd: 0.03, change24hPct: 12.25 }),
    holding({
      symbol: null,
      name: null,
      mint: 'Mystery9xyZ',
      priceUsd: null,
      valueUsd: null,
      change24hPct: null,
      priceAgeSeconds: null,
    }),
  ],
};

describe('wallet summary (FR-WAL-002)', () => {
  it('names tokenized stocks and real-world assets (F14)', () => {
    const wallet = {
      ...WALLET,
      holdings: WALLET.holdings.map((h) =>
        h.symbol === 'TSLAx' ? { ...h, assetKind: 'stock' } : h,
      ),
    };
    expect(buildWalletSummary(wallet)).toContain(
      'Tokenized stocks and real-world assets: TSLAx $5,010.',
    );
    expect(buildWalletSummary(WALLET)).not.toContain('Tokenized stocks');
  });

  it('states count, total, largest, top mover and unpriced tokens', () => {
    expect(buildWalletSummary(WALLET)).toBe(
      'This wallet holds 4 tokens, worth about $5,160 in total. ' +
        'Largest: TSLAx $5,010, SOL $150.00 and Bonk 3 cents. ' +
        'Biggest move today: Bonk up 12 percent. ' +
        'Price unavailable for token ending in 9xyZ.',
    );
  });

  it('adds the CoinGecko attribution when asked', () => {
    expect(buildWalletSummary(WALLET, { includeAttribution: true })).toMatch(
      /Prices from CoinGecko\.$/,
    );
  });

  it('says it is the demo wallet', () => {
    expect(buildWalletSummary({ ...WALLET, isDemo: true })).toMatch(/^This is the demo wallet\./);
  });

  it('never invents a total when prices are unavailable (INV-4)', () => {
    const text = buildWalletSummary({
      ...WALLET,
      pricing: 'unavailable',
      totalUsd: 0,
      holdings: WALLET.holdings.map((h) => ({
        ...h,
        priceUsd: null,
        valueUsd: null,
        change24hPct: null,
      })),
    });
    expect(text).toContain("Prices are unavailable right now, so I can't give a total.");
    expect(text).not.toContain('$');
  });

  it('states the age of prices older than 5 minutes (INV-4)', () => {
    const stale = {
      ...WALLET,
      holdings: [holding({ priceAgeSeconds: 600, valueUsd: 2 })],
      totalUsd: 2,
    };
    expect(buildWalletSummary(stale)).toContain('Prices are 10 minutes old.');
  });

  it('handles an empty wallet', () => {
    expect(buildWalletSummary({ ...WALLET, holdings: [], totalUsd: 0 })).toBe(
      'This wallet holds no tokens.',
    );
  });

  it('names more than three unpriced tokens with a count', () => {
    const unpriced = ['A', 'B', 'C', 'D', 'E'].map((s) =>
      holding({ symbol: s, priceUsd: null, valueUsd: null }),
    );
    const text = buildWalletSummary({ ...WALLET, holdings: [WALLET.holdings[0], ...unpriced] });
    expect(text).toContain('Price unavailable for A, B, C, and 2 more.');
  });
});

describe('speakable helpers', () => {
  it.each([
    [0.001, 'less than 1 cent'],
    [0.01, '1 cent'],
    [0.39, '39 cents'],
    [0.994, '99 cents'],
    [0.996, '$1.00'],
    [12.345, '$12.35'],
    [1234.5, '$1,235'],
  ])('speakUsd(%s) → %s', (value, text) => expect(speakUsd(value)).toBe(text));

  it.each([
    ['70.248384', '70.25'],
    ['1500000.4', '1,500,000'],
    ['0.000123456', '0.000123'],
    ['0', '0'],
  ])('speakAmount(%s) → %s', (value, text) => expect(speakAmount(value)).toBe(text));

  it.each([
    [12.25, 'up 12 percent'],
    [-3.07, 'down 3.1 percent'],
    [0.01, 'flat'],
  ])('speakMove(%s) → %s', (value, text) => expect(speakMove(value)).toBe(text));

  it('strips symbols that speak badly', () => {
    expect(tokenName({ symbol: '$WIF', mint: 'x' })).toBe('WIF');
  });
});
