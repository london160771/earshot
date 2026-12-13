import { gapText, saferText, speakLargeUsd } from '../rwa/rwaText.js';

const SMALL_SHARE_PCT = 0.1;
const SHARE_DECIMALS = 10;
const MARKET_KINDS = new Set(['stock', 'etf']);

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function gapSentence(rwa) {
  if (rwa.risks.includes('gap_not_comparable')) return `${capitalize(gapText(rwa))}.`;
  if (rwa.gapPct === null) return `${gapText(rwa)}.`;
  return `It trades ${gapText(rwa)}.`;
}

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
  if (rwa.risks.includes('not_listed'))
    reasons.push(`this is not the ${rwa.name} token Earshot lists`);
  if (rwa.risks.includes('gap_not_comparable'))
    reasons.push("its price can't be compared with the average");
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
    `${rwa.name} token${rwa.symbol ? ` ${rwa.symbol}` : ''}, issued by ${rwa.issuer}. ${gapSentence(rwa)}`,
    liquidity,
    shareText(rwa.tradeSharePct),
  ];
  const safer = saferText(rwa.listedVersion);
  if (safer) parts.push(safer);
  if (rwa.usMarketOpen === false && MARKET_KINDS.has(rwa.kind))
    parts.push('The US stock market is closed now, so the price can drift.');
  return parts;
}
