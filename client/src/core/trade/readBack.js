import { speakAmount, speakUsd, tokenName } from '../summary/speakable.js';
import { BPS_PER_PERCENT, HIGH_PRICE_IMPACT_PCT, SIGNATURE_EDGE } from './config.js';
import { formatUnits } from './units.js';
import { assetCheckText, assetWarning } from './assetCheck.js';

const SOL_DECIMALS = 9;
const SMALL_PERCENT = 0.01;

function spokenTokens(baseUnits, token, { estimate = false } = {}) {
  const exact = formatUnits(baseUnits, token.decimals);
  const spoken = speakAmount(exact);
  const prefix = estimate || spoken !== exact ? 'about ' : '';
  return `${prefix}${spoken} ${tokenName(token)}`;
}

function percent(value) {
  if (value === 0) return '0 percent';
  if (value < SMALL_PERCENT) return 'less than 0.01 percent';
  return `${Number(value.toFixed(2))} percent`;
}

function bps(value) {
  return value === null ? 'unknown' : percent(value / BPS_PER_PERCENT);
}

export function exactAmounts(quote) {
  return {
    amountIn: `${formatUnits(quote.amountIn, quote.tokenIn.decimals)} ${tokenName(quote.tokenIn)}`,
    amountOut: `${formatUnits(quote.amountOut, quote.tokenOut.decimals)} ${tokenName(quote.tokenOut)}`,
    minAmountOut: `${formatUnits(quote.minAmountOut, quote.tokenOut.decimals)} ${tokenName(quote.tokenOut)}`,
    networkFee:
      quote.networkFeeLamports === null
        ? 'set when a wallet is connected'
        : `${formatUnits(quote.networkFeeLamports, SOL_DECIMALS)} SOL`,
  };
}

export const CONFIRM_TAIL = 'Say confirm or press Enter, twice. Escape cancels.';

function dealSentence(quote) {
  const worth =
    quote.inValueUsd === null ? 'value unavailable' : `worth about ${speakUsd(quote.inValueUsd)}`;
  const swapIn = `Swap ${spokenTokens(quote.amountIn, quote.tokenIn)}, ${worth}`;
  const minimum = spokenTokens(quote.minAmountOut, quote.tokenOut);
  if (quote.guaranteedPrice && quote.minAmountOut === quote.amountOut) {
    return `${swapIn}, for at least ${minimum}, fixed price.`;
  }
  return `${swapIn}, for ${spokenTokens(quote.amountOut, quote.tokenOut, { estimate: true })}.`;
}

function minimumSentence(quote) {
  const minimum = spokenTokens(quote.minAmountOut, quote.tokenOut);
  if (quote.guaranteedPrice) {
    return quote.minAmountOut === quote.amountOut ? null : `At least ${minimum}, fixed price.`;
  }
  if (quote.readOnly && !quote.slippageBps) return 'Slippage is set when a wallet is connected.';
  return `At least ${minimum}, slippage ${bps(quote.slippageBps)}.`;
}

export function buildReadBack(quote) {
  const impact =
    quote.priceImpactPct === null
      ? 'Price impact unknown'
      : `Price impact ${percent(quote.priceImpactPct)}`;
  const parts = [
    dealSentence(quote),
    ...assetCheckText(quote.rwa),
    minimumSentence(quote),
    `${impact}, Jupiter fee ${bps(quote.feeBps)}.`,
  ].filter(Boolean);
  const warning = assetWarning(quote.rwa);
  if (warning) parts.unshift(warning);
  if (quote.highPriceImpact) {
    parts.unshift(
      `Warning: price impact is over ${HIGH_PRICE_IMPACT_PCT} percent. This needs a third confirmation.`,
    );
  }
  parts.push(CONFIRM_TAIL);
  return parts.join(' ');
}

export function confirmPrompt(outcome, quote = null) {
  if (outcome === 'again' || outcome === 'ignored') return 'Confirm once more to go ahead.';
  if (outcome === 'impact' && quote && !quote.highPriceImpact)
    return 'This trade has a warning. Confirm a third time to go ahead, or cancel.';
  if (outcome === 'impact')
    return `Price impact is over ${HIGH_PRICE_IMPACT_PCT} percent. Confirm a third time to go ahead, or cancel.`;
  return null;
}

export const READ_ONLY_END =
  'That was a real quote, but this is Try it mode, so nothing can be signed. Nothing was sent. Sign in with your wallet on the Trade screen to swap.';
export const SIGNING_NOW = 'Opening your wallet. Nothing is sent until you approve.';
export const EXPIRED_REQUOTE = 'The quote is older than 30 seconds. Getting a new quote.';
export const PRICE_MOVED = 'Price moved. New quote:';

export function freshPriceText(quote) {
  return `Fresh price: at least ${spokenTokens(quote.minAmountOut, quote.tokenOut)}.`;
}

export function shortSignature(signature) {
  return `${signature.slice(0, SIGNATURE_EDGE)} … ${signature.slice(-SIGNATURE_EDGE)}`;
}

export function buildResult(quote, result) {
  const reported = typeof result.amountOut === 'string' && /^\d+$/.test(result.amountOut);
  const received = reported
    ? `received ${spokenTokens(result.amountOut, quote.tokenOut)}`
    : `expect ${spokenTokens(quote.amountOut, quote.tokenOut)}`;
  return `Done. You swapped ${spokenTokens(quote.amountIn, quote.tokenIn)} and ${received}. Transaction ${shortSignature(result.signature)}. Say repeat to hear this again.`;
}
