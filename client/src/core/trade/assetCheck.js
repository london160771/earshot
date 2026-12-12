import { gapText, speakLargeUsd } from '../rwa/rwaText.js';

const SMALL_SHARE_PCT = 0.1;
const SHARE_DECIMALS = 10;
const MARKET_KINDS = new Set(['stock', 'etf']);

export function needsExtraConfirm(quote) {
  return Boolean(quote?.highPriceImpact || quote?.rwa?.needsExtraConfirm);
}

function shareText(sharePct) {
  if (sharePct === null) return 'I could not check your trade against the biggest pool.';
  if (sharePct < SMALL_SHARE_PCT) return 'Your trade is under 0.1 percent of the biggest pool.';
  return `Your trade is ${Math.round(sharePct * SHARE_DECIMALS) / SHARE_DECIMALS} percent of the biggest pool.`;
}

export function assetWarning(rwa) {
  if (!rwa?.needsExtraConfirm) return null;
  const reasons = [];
  if (rwa.risks.includes('gap_wide')) reasons.push('the price is far from the average');
  if (rwa.risks.includes('gap_unknown')) reasons.push('the average price is unavailable');
  if (rwa.risks.includes('liquidity_low')) reasons.push('liquidity is very low');
  if (rwa.risks.includes('liquidity_unknown')) reasons.push('liquidity is unknown');
  if (rwa.risks.includes('trade_large')) reasons.push('your trade is large for the pool');
  if (rwa.risks.includes('trade_share_unknown')) reasons.push('pool size is unknown');
  return `Warning: ${reasons.join(', and ')}. This needs a third confirmation.`;
}

export function assetCheckText(rwa) {
  if (!rwa) return [];
  const liquidity =
    rwa.liquidityUsd === null
      ? 'Liquidity unknown.'
      : `Liquidity about ${speakLargeUsd(rwa.liquidityUsd)}.`;
  const parts = [
    `${rwa.name} token ${rwa.symbol}, issued by ${rwa.issuer}. It trades ${gapText(rwa)}.`,
    liquidity,
    shareText(rwa.tradeSharePct),
  ];
  if (rwa.usMarketOpen === false && MARKET_KINDS.has(rwa.kind))
    parts.push('The US stock market is closed now, so the price can drift.');
  return parts;
}
