import { describe, expect, it } from 'vitest';
import { assetCheckText, assetDetails, needsExtraConfirm } from '../src/core/trade/assetCheck.js';
import { KNOWN_TOKENS, MIN_CONFIRM_GAP_MS } from '../src/core/trade/config.js';
import { buildReadBack, confirmPrompt } from '../src/core/trade/readBack.js';
import { freshQuoteMatches } from '../src/core/trade/refresh.js';
import {
  TRADE_STATES as S,
  createTrade,
  readyToSign,
  transition,
} from '../src/core/trade/stateMachine.js';

const USDC = { mint: KNOWN_TOKENS.usdc.mint, symbol: 'USDC', decimals: 6 };
const NVDA = { mint: 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh', symbol: 'NVDAx', decimals: 8 };
const RWA = Object.freeze({
  mint: NVDA.mint,
  side: 'buy',
  name: 'NVIDIA',
  symbol: 'NVDAx',
  kind: 'stock',
  issuer: 'xStocks',
  gapPct: 0.25,
  gapWarning: false,
  liquidityUsd: 4_023_068,
  topPool: { name: 'NVDAx / USDC', reserveUsd: 2_360_751 },
  tradeSharePct: 0.0002,
  usMarketOpen: false,
  risks: [],
  needsExtraConfirm: false,
});
const QUOTE = Object.freeze({
  requestId: 'r1',
  readOnly: false,
  transaction: 'AQ==',
  tokenIn: USDC,
  tokenOut: NVDA,
  amountIn: '5000000',
  amountOut: '3895000',
  minAmountOut: '3880000',
  inValueUsd: 5,
  priceImpactPct: 0.11,
  highPriceImpact: false,
  feeBps: 2,
  slippageBps: 50,
  networkFeeLamports: '9581',
  rwa: RWA,
});
const T0 = 1_000_000;
const thin = {
  ...RWA,
  liquidityUsd: 1628,
  risks: ['liquidity_low', 'gap_wide'],
  gapPct: 6.2,
  gapWarning: true,
  needsExtraConfirm: true,
};

function confirmed(quote, presses) {
  let t = createTrade({ slots: {} }, T0);
  t = transition(t, { type: 'QUOTED', quote, now: T0 });
  t = transition(t, { type: 'READ_BACK', now: T0 + 10 });
  for (let i = 1; i <= presses; i += 1)
    t = transition(t, { type: 'CONFIRM', now: T0 + i * (MIN_CONFIRM_GAP_MS + 1) });
  return t;
}

describe('read-back for tokenized stocks (F14)', () => {
  it('sums up a healthy stock in one short line and names the closed market', () => {
    const text = buildReadBack(QUOTE);
    expect(text).toMatch(
      /^Swap 5 USDC, worth about \$5\.00, for about 0\.0389 NVDAx\. NVIDIA by xStocks, fair price, enough liquidity\. US market closed\. At least /,
    );
    expect(text).not.toContain('Warning');
    expect(text.split(' ').length).toBeLessThanOrEqual(45);
  });

  it('names a 2 to 5 percent gap even when the stock is otherwise healthy', () => {
    expect(assetCheckText({ ...RWA, gapPct: 3.1, gapWarning: true })[0]).toBe(
      'NVIDIA by xStocks, 3.1 percent above the average tokenized price, enough liquidity.',
    );
  });

  it('shows the full stock checks on screen', () => {
    expect(assetDetails(RWA)).toEqual([
      ['Price vs average', '0.3 percent above the average tokenized price'],
      ['Liquidity', '4 million dollars'],
      ['Share of biggest pool', 'Under 0.1 percent'],
    ]);
    expect(assetDetails(null)).toEqual([]);
  });

  it('reads every check in full when something is wrong', () => {
    const text = buildReadBack({ ...QUOTE, rwa: thin });
    expect(text).toContain('Liquidity about');
    expect(text).toContain('of the biggest pool');
  });

  it('leaves ordinary swaps unchanged', () => {
    expect(assetCheckText(null)).toEqual([]);
    expect(buildReadBack({ ...QUOTE, rwa: null })).not.toContain('by xStocks');
  });

  it('safety lab 8: a thin, off-reference token is warned about first and needs a third confirm', () => {
    const quote = { ...QUOTE, rwa: thin };
    expect(buildReadBack(quote)).toMatch(
      /^Warning: the price is far from the average, and liquidity is very low\. This needs a third confirmation\./,
    );
    let t = confirmed(quote, 2);
    expect(t).toMatchObject({ state: S.CONFIRM_2, outcome: 'impact' });
    expect(confirmPrompt(t.outcome, t.quote)).toBe(
      'This trade has a warning. Confirm a third time to go ahead, or cancel.',
    );
    expect(readyToSign(t, t.lastConfirmAttemptAt)).toBe(false);
    t = confirmed(quote, 3);
    expect(readyToSign(t, t.lastConfirmAttemptAt)).toBe(true);
  });

  it('a healthy asset still needs exactly two confirmations', () => {
    const t = confirmed(QUOTE, 2);
    expect(t.outcome).toBe('ready');
    expect(readyToSign(t, t.lastConfirmAttemptAt)).toBe(true);
  });

  it('a fresh quote that turns risky is read back again', () => {
    expect(needsExtraConfirm({ ...QUOTE, rwa: thin })).toBe(true);
    expect(freshQuoteMatches(QUOTE, { ...QUOTE, rwa: thin })).toBe(false);
    expect(freshQuoteMatches(QUOTE, QUOTE)).toBe(true);
  });

  it('says when the pool share could not be checked', () => {
    expect(
      assetCheckText({
        ...RWA,
        tradeSharePct: null,
        kind: 'treasury',
        risks: ['trade_share_unknown'],
        needsExtraConfirm: true,
      }),
    ).toEqual([
      'NVIDIA token NVDAx by xStocks, 0.3 percent above the average tokenized price.',
      'Liquidity about 4 million dollars, your share of the biggest pool unknown.',
    ]);
  });

  it('reads an unknown average price as a full sentence', () => {
    expect(
      assetCheckText({ ...RWA, gapPct: null, risks: ['gap_unknown'], needsExtraConfirm: true })[0],
    ).toBe('NVIDIA token NVDAx by xStocks. Average tokenized price unavailable.');
    expect(assetCheckText({ ...RWA, symbol: null, needsExtraConfirm: true })[0]).toMatch(
      /^NVIDIA token by/,
    );
  });

  it("warns about another issuer's thin token and names the listed one", () => {
    const ondo = {
      ...RWA,
      symbol: 'NVDAON',
      issuer: 'Ondo Finance',
      listed: false,
      gapPct: 3.9,
      gapWarning: true,
      liquidityUsd: 1628,
      tradeSharePct: 0.03,
      risks: ['not_listed', 'liquidity_low'],
      needsExtraConfirm: true,
      listedVersion: { name: 'NVIDIA', issuer: 'xStocks', liquidityUsd: 4_100_000 },
    };
    const text = buildReadBack({ ...QUOTE, rwa: ondo });
    expect(text).toMatch(
      /^Warning: this is not the NVIDIA token Earshot lists, and liquidity is very low\. This needs a third confirmation\./,
    );
    expect(text).toContain(
      'Earshot lists NVIDIA from xStocks, with about 4.1 million dollars of liquidity.',
    );
  });

  it('does not compare a token that tracks a different amount', () => {
    const vnx = {
      ...RWA,
      name: 'Gold',
      symbol: 'VNXAU',
      issuer: 'VNX',
      kind: 'commodity',
      risks: ['not_listed', 'gap_not_comparable'],
      needsExtraConfirm: true,
    };
    expect(assetCheckText(vnx)[0]).toBe(
      "Gold token VNXAU by VNX. Its price can't be compared with the average tokenized price. It may track a different amount, such as a gram instead of an ounce.",
    );
  });
});
