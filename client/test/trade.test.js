import { describe, expect, it } from 'vitest';
import { amountInBaseUnits, spendable } from '../src/core/trade/amountIn.js';
import { KNOWN_TOKENS, MIN_CONFIRM_GAP_MS, QUOTE_TTL_MS } from '../src/core/trade/config.js';
import {
  buildReadBack,
  buildResult,
  confirmPrompt,
  exactAmounts,
} from '../src/core/trade/readBack.js';
import {
  IllegalTransitionError,
  TRADE_STATES as S,
  createTrade,
  readyToSign,
  transition,
} from '../src/core/trade/stateMachine.js';
import { formatUnits, parseUnits } from '../src/core/trade/units.js';
import { base64ToBytes, bytesToBase64 } from '../src/core/trade/base64.js';
import { buildOrdersSummary, openOrders } from '../src/core/trade/orderText.js';
import { freshQuoteMatches } from '../src/core/trade/refresh.js';

const SOL = { mint: KNOWN_TOKENS.sol.mint, symbol: 'SOL', decimals: 9 };
const USDC = { mint: KNOWN_TOKENS.usdc.mint, symbol: 'USDC', decimals: 6 };
const QUOTE = Object.freeze({
  requestId: 'r1',
  readOnly: false,
  transaction: 'AQ==',
  tokenIn: SOL,
  tokenOut: USDC,
  amountIn: '1000000000',
  amountOut: '150250000',
  minAmountOut: '149600000',
  inValueUsd: 150.31,
  priceImpactPct: 0.07,
  highPriceImpact: false,
  feeBps: 2,
  slippageBps: 43,
  networkFeeLamports: '9581',
});
const T0 = 1_000_000;

function readBackTrade(quote = QUOTE) {
  let t = createTrade({ slots: {} }, T0);
  t = transition(t, { type: 'QUOTED', quote, now: T0 });
  return transition(t, { type: 'READ_BACK', now: T0 + 10 });
}

const confirmAt = (t, at) => transition(t, { type: 'CONFIRM', now: at });

describe('money units (INV-1)', () => {
  it('parses and formats decimal strings exactly with BigInt', () => {
    expect(parseUnits('1.5', 9)).toBe(1_500_000_000n);
    expect(parseUnits('0.000000001', 9)).toBe(1n);
    expect(parseUnits('12', 6)).toBe(12_000_000n);
    expect(parseUnits('1.10', 1)).toBe(11n);
    expect(parseUnits('0.0000001', 6)).toBeNull();
    expect(parseUnits('abc', 6)).toBeNull();
    expect(formatUnits(1_500_000_000n, 9)).toBe('1.5');
    expect(formatUnits('123456789012345678901234567890', 9)).toBe('123456789012345678901.23456789');
  });

  it('round-trips base64 transactions', () => {
    const bytes = Uint8Array.from([0, 1, 254, 255, 128]);
    expect(base64ToBytes(bytesToBase64(bytes))).toEqual(bytes);
  });
});

describe('amount in base units', () => {
  const sol = { ...SOL, native: true, amount: '1000000000', priceUsd: 150 };
  const usdc = { ...USDC, native: false, amount: '25000000', priceUsd: 1 };

  it('keeps a SOL fee reserve for all and half', () => {
    expect(spendable(sol)).toBe(990_000_000n);
    expect(amountInBaseUnits({ kind: 'all' }, sol)).toEqual({ ok: true, amount: 990_000_000n });
    expect(amountInBaseUnits({ kind: 'fraction', value: '0.5' }, sol).amount).toBe(495_000_000n);
    expect(amountInBaseUnits({ kind: 'all' }, usdc).amount).toBe(25_000_000n);
  });

  it('turns units and dollars into base units', () => {
    expect(amountInBaseUnits({ kind: 'units', value: '0.25' }, sol).amount).toBe(250_000_000n);
    expect(amountInBaseUnits({ kind: 'usd', value: '10' }, usdc).amount).toBe(10_000_000n);
    expect(amountInBaseUnits({ kind: 'usd', value: '15' }, sol).amount).toBe(100_000_000n);
  });

  it('fails closed without a price, with too many decimals, or with nothing to spend', () => {
    const unpriced = { ...sol, priceUsd: null };
    expect(amountInBaseUnits({ kind: 'usd', value: '10' }, unpriced)).toMatchObject({
      ok: false,
      message: "Price unavailable for SOL, so I can't turn dollars into SOL.",
    });
    expect(amountInBaseUnits({ kind: 'units', value: '0.0000001' }, usdc).ok).toBe(false);
    expect(amountInBaseUnits({ kind: 'all' }, { ...sol, amount: '5000' })).toMatchObject({
      ok: false,
      message: "You don't have enough SOL to swap. Nothing was sent.",
    });
  });
});

describe('trade state machine (PRD §11.1, INV-2)', () => {
  it('walks the full happy path and logs every transition', () => {
    let t = readBackTrade();
    t = confirmAt(t, T0 + 1000);
    expect(t).toMatchObject({ state: S.CONFIRM_1, outcome: 'again' });
    expect(readyToSign(t, T0 + 1000)).toBe(false);
    t = confirmAt(t, T0 + 2000);
    expect(t).toMatchObject({ state: S.CONFIRM_2, outcome: 'ready' });
    expect(readyToSign(t, T0 + 2000)).toBe(true);
    t = transition(t, { type: 'SIGN', now: T0 + 2001 });
    t = transition(t, { type: 'SUBMITTED', now: T0 + 3000 });
    t = transition(t, { type: 'DONE', now: T0 + 4000, result: { signature: 's' } });
    expect(t.log.map((e) => e.to)).toEqual([
      S.PARSED,
      S.QUOTED,
      S.READ_BACK,
      S.CONFIRM_1,
      S.CONFIRM_2,
      S.SIGNING,
      S.SUBMITTED,
      S.DONE,
    ]);
  });

  it('safety lab 2: one confirmation never reaches signing', () => {
    const t = confirmAt(readBackTrade(), T0 + 1000);
    expect(t.state).toBe(S.CONFIRM_1);
    expect(confirmPrompt(t.outcome)).toBe('Confirm once more to go ahead.');
    expect(() => transition(t, { type: 'SIGN', now: T0 + 1001 })).toThrow(IllegalTransitionError);
  });

  it('cannot sign without a read-back first', () => {
    let t = createTrade({}, T0);
    t = transition(t, { type: 'QUOTED', quote: QUOTE, now: T0 });
    expect(() => confirmAt(t, T0 + 1000)).toThrow(IllegalTransitionError);
    expect(() => transition(t, { type: 'SIGN', now: T0 })).toThrow(IllegalTransitionError);
  });

  it('ignores a second press that comes too fast or from a held key', () => {
    let t = confirmAt(readBackTrade(), T0 + 1000);
    t = confirmAt(t, T0 + 1000 + MIN_CONFIRM_GAP_MS - 1);
    expect(t).toMatchObject({ state: S.CONFIRM_1, outcome: 'ignored' });
    t = confirmAt(t, T0 + 1000 + 2 * MIN_CONFIRM_GAP_MS - 2);
    expect(t.state).toBe(S.CONFIRM_1);
    t = confirmAt(t, T0 + 1000 + 3 * MIN_CONFIRM_GAP_MS);
    expect(t.state).toBe(S.CONFIRM_2);
  });

  it('safety lab 3: a quote older than 30 s goes back to QUOTED for a new quote', () => {
    let t = confirmAt(readBackTrade(), T0 + 1000);
    t = confirmAt(t, T0 + QUOTE_TTL_MS + 1);
    expect(t).toMatchObject({ state: S.QUOTED, outcome: 'expired', confirmations: 0 });
    t = transition(t, { type: 'QUOTED', quote: QUOTE, now: T0 + QUOTE_TTL_MS + 500 });
    t = transition(t, { type: 'READ_BACK', now: T0 + QUOTE_TTL_MS + 600 });
    expect(t.state).toBe(S.READ_BACK);
  });

  it('will not sign once the quote is older than 30 s even after two confirmations', () => {
    let t = confirmAt(readBackTrade(), T0 + 1000);
    t = confirmAt(t, T0 + 2000);
    expect(readyToSign(t, T0 + QUOTE_TTL_MS + 1)).toBe(false);
    expect(() => transition(t, { type: 'SIGN', now: T0 + QUOTE_TTL_MS + 1 })).toThrow();
  });

  it('needs a third confirmation for price impact over 5 percent', () => {
    let t = readBackTrade({ ...QUOTE, priceImpactPct: 7.2, highPriceImpact: true });
    t = confirmAt(t, T0 + 1000);
    t = confirmAt(t, T0 + 2000);
    expect(t).toMatchObject({ state: S.CONFIRM_2, outcome: 'impact' });
    expect(readyToSign(t, T0 + 2000)).toBe(false);
    t = confirmAt(t, T0 + 3000);
    expect(readyToSign(t, T0 + 3000)).toBe(true);
  });

  it('safety lab 7: cancels before signing, never after', () => {
    for (const steps of [0, 1, 2]) {
      let t = readBackTrade();
      for (let i = 0; i < steps; i += 1) t = confirmAt(t, T0 + 1000 * (i + 1));
      expect(transition(t, { type: 'CANCEL', now: T0 + 5000 }).state).toBe(S.CANCELLED);
    }
    let t = confirmAt(confirmAt(readBackTrade(), T0 + 1000), T0 + 2000);
    t = transition(t, { type: 'SIGN', now: T0 + 2001 });
    expect(() => transition(t, { type: 'CANCEL', now: T0 + 2002 })).toThrow();
  });

  it('throws on illegal transitions', () => {
    const t = createTrade({}, T0);
    expect(() => transition(t, { type: 'DONE', now: T0 })).toThrow(IllegalTransitionError);
    expect(() => transition(t, { type: 'BOGUS', now: T0 })).toThrow(IllegalTransitionError);
    const cancelled = transition(t, { type: 'CANCEL', now: T0 });
    expect(() => transition(cancelled, { type: 'QUOTED', now: T0 })).toThrow();
  });
});

describe('read-back text', () => {
  it('states amount in, USD value, amount out, minimum, slippage, impact and fee', () => {
    expect(buildReadBack(QUOTE)).toBe(
      'Swap 1 SOL, worth about $150.31, for about 150.25 USDC. At least 149.6 USDC, slippage 0.43 percent. Price impact 0.07 percent, Jupiter fee 0.02 percent. Say confirm or press Enter, twice. Escape cancels.',
    );
  });

  it('keeps the spoken read-back short enough to finish well inside the quote life', () => {
    const words = buildReadBack({
      ...QUOTE,
      slippageBps: 0,
      guaranteedPrice: true,
      minAmountOut: QUOTE.amountOut,
    });
    expect(words.split(' ').length).toBeLessThanOrEqual(30);
  });

  it('shows the network fee on screen instead of speaking it', () => {
    expect(buildReadBack(QUOTE)).not.toContain('Network fee');
    expect(exactAmounts(QUOTE).networkFee).toBe('0.000009581 SOL');
    expect(exactAmounts({ ...QUOTE, networkFeeLamports: null }).networkFee).toBe(
      'set when a wallet is connected',
    );
  });

  it('warns about high impact and says when values are unknown', () => {
    const text = buildReadBack({
      ...QUOTE,
      highPriceImpact: true,
      priceImpactPct: null,
      inValueUsd: null,
      networkFeeLamports: null,
    });
    expect(text).toMatch(
      /^Warning: price impact is over 5 percent\. This needs a third confirmation\./,
    );
    expect(text).toContain('value unavailable');
    expect(text).toContain('Price impact unknown, Jupiter fee');
    expect(buildReadBack({ ...QUOTE, readOnly: true, slippageBps: 0 })).toContain(
      'Slippage is set when a wallet is connected.',
    );
  });

  it('says a market maker fixed price has no slippage instead of 0 percent', () => {
    const text = buildReadBack({ ...QUOTE, slippageBps: 0, guaranteedPrice: true });
    expect(text).toContain('At least 149.6 USDC, fixed price.');
    expect(text).not.toContain('slippage 0 percent');
    const exact = buildReadBack({
      ...QUOTE,
      slippageBps: 0,
      guaranteedPrice: true,
      minAmountOut: QUOTE.amountOut,
    });
    expect(exact).toMatch(
      /^Swap 1 SOL, worth about \$150\.31, for at least 150\.25 USDC, fixed price\. Price impact/,
    );
  });

  it('announces the result with the received amount and a short signature', () => {
    expect(buildResult(QUOTE, { signature: 'ABCDEFGHWXYZ', amountOut: '150100000' })).toBe(
      'Done. You swapped 1 SOL and received 150.1 USDC. Transaction ABCD … WXYZ. Say repeat to hear this again.',
    );
  });
});

describe('order text', () => {
  const order = (id, state, createdAt) => ({
    id,
    state,
    createdAt,
    inputSymbol: 'BONK',
    outputSymbol: 'USDC',
    triggerSymbol: 'BONK',
    inputDecimals: 5,
    amountIn: '100000000000',
    triggerPriceUsd: 0.00003,
    triggerCondition: 'below',
  });

  it('numbers open orders oldest first and skips closed ones', () => {
    const list = [order('b', 'open', 2), order('x', 'filled', 0), order('a', 'pending', 1)];
    expect(openOrders(list).map((o) => o.id)).toEqual(['a', 'b']);
    expect(buildOrdersSummary(list)).toBe(
      'You have 2 open limit orders. 1: swap 1,000,000 BONK for USDC when BONK falls to $0.00003. 2: swap 1,000,000 BONK for USDC when BONK falls to $0.00003.',
    );
    expect(buildOrdersSummary([order('x', 'cancelled', 0)])).toBe('You have no open limit orders.');
  });
});

describe('fresh quote before signing', () => {
  const HEARD = {
    tokenIn: { mint: 'a' },
    tokenOut: { mint: 'b' },
    amountIn: '100',
    minAmountOut: '10000',
    highPriceImpact: false,
  };

  it('accepts a fresh quote within 0.5 percent of the minimum heard', () => {
    expect(freshQuoteMatches(HEARD, { ...HEARD, minAmountOut: '9950' })).toBe(true);
    expect(freshQuoteMatches(HEARD, { ...HEARD, minAmountOut: '10500' })).toBe(true);
  });

  it('rejects a worse price, a new high impact or a different deal', () => {
    expect(freshQuoteMatches(HEARD, { ...HEARD, minAmountOut: '9949' })).toBe(false);
    expect(freshQuoteMatches(HEARD, { ...HEARD, highPriceImpact: true })).toBe(false);
    expect(freshQuoteMatches(HEARD, { ...HEARD, amountIn: '101' })).toBe(false);
    expect(freshQuoteMatches(HEARD, { ...HEARD, tokenOut: { mint: 'c' } })).toBe(false);
  });

  it('a refreshed quote keeps both confirmations; a moved price resets them', () => {
    let t = createTrade({}, 0, { confirmWindowMs: 120_000 });
    t = transition(t, { type: 'QUOTED', quote: HEARD, now: 0 });
    t = transition(t, { type: 'READ_BACK', now: 0 });
    t = transition(t, { type: 'CONFIRM', now: 60_000 });
    t = transition(t, { type: 'CONFIRM', now: 61_000 });
    expect(readyToSign(t, 61_000)).toBe(false);
    const refreshed = transition(t, { type: 'REFRESHED', quote: HEARD, now: 62_000 });
    expect(readyToSign(refreshed, 62_000)).toBe(true);
    const moved = transition(t, { type: 'PRICE_MOVED', quote: HEARD, now: 62_000 });
    expect(moved).toMatchObject({ state: 'QUOTED', confirmations: 0, outcome: 'moved' });
  });
});
