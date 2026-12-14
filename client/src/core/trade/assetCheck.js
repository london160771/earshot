import { gapText, saferText, speakLargeUsd } from '../rwa/rwaText.js';

const SMALL_SHARE_PCT = 0.1;
const SHARE_DECIMALS = 10;
const MARKET_KINDS = new Set(['stock', 'etf']);

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function gapSentence(rwa) {
  if (rwa.risks.includes('gap_not_comparable')) return `. ${capitalize(gapText(rwa))}.`;
  if (rwa.gapPct === null) return `. ${gapText(rwa)}.`;
  return `, ${gapText(rwa)}.`;
}

export function needsExtraConfirm(quote) {
  return Boolean(quote?.highPriceImpact || quote?.rwa?.needsExtraConfirm);
}

function shareValue(sharePct) {
  if (sharePct === null) return 'Unknown';
  if (sharePct < SMALL_SHARE_PCT) return 'Under 0.1 percent';
  return `${Math.round(sharePct * SHARE_DECIMALS) / SHARE_DECIMALS} percent`;
}

function shareText(sharePct) {
  if (sharePct === null) return 'your share of the biggest pool unknown';
  if (sharePct < SMALL_SHARE_PCT) return 'your trade under 0.1 percent of the biggest pool';
  return `your trade ${Math.round(sharePct * SHARE_DECIMALS) / SHARE_DECIMALS} percent of the biggest pool`;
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

function healthyText(rwa) {
  const price = rwa.gapWarning ? gapText(rwa) : 'fair price';
  const parts = [`${rwa.name} by ${rwa.issuer}, ${price}, enough liquidity.`];
  if (rwa.usMarketOpen === false && MARKET_KINDS.has(rwa.kind)) parts.push('US market closed.');
  return parts;
}

export function assetDetails(rwa) {
  if (!rwa) return [];
  return [
    ['Price vs average', capitalize(gapText(rwa))],
    ['Liquidity', rwa.liquidityUsd === null ? 'Unknown' : speakLargeUsd(rwa.liquidityUsd)],
    ['Share of biggest pool', shareValue(rwa.tradeSharePct)],
  ];
}

export function assetCheckText(rwa) {
  if (!rwa) return [];
  if (!rwa.needsExtraConfirm) return healthyText(rwa);
  const liquidity =
    rwa.liquidityUsd === null
      ? 'Liquidity unknown'
      : `Liquidity about ${speakLargeUsd(rwa.liquidityUsd)}`;
  const parts = [
    `${rwa.name} token${rwa.symbol ? ` ${rwa.symbol}` : ''} by ${rwa.issuer}${gapSentence(rwa)}`,
    `${liquidity}, ${shareText(rwa.tradeSharePct)}.`,
  ];
  const safer = saferText(rwa.listedVersion);
  if (safer) parts.push(safer);
  if (rwa.usMarketOpen === false && MARKET_KINDS.has(rwa.kind))
    parts.push('US market closed, price can drift.');
  return parts;
}
