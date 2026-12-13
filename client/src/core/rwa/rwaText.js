import { speakMove, speakPrice, speakUsd } from '../summary/speakable.js';

export const RWA_TEXT = Object.freeze({
  disclosure:
    'Tokenized stocks and real-world assets are issued by third parties. They trade on Solana when the stock market is closed, and issuer rules may limit who can hold them.',
  marketClosed:
    'The US stock market is closed now. Stock token prices can drift from the stock until it opens.',
  reference:
    'Average tokenized price means the average across all chains and issuers, by CoinGecko.',
  notListed: 'is not in the stocks and real-world assets list.',
  empty: 'Stocks and real-world assets are not loaded yet.',
});

const DATA_BY = 'Data by CoinGecko.';
const MARKET_KINDS = new Set(['stock', 'etf']);
const IN_LINE_PCT = 0.05;
const GAP_DECIMALS = 10;
const MILLION = 1_000_000;
const THOUSAND = 1_000;
const MILLION_DECIMALS = 10;

function roundGap(pct) {
  return Math.round(Math.abs(pct) * GAP_DECIMALS) / GAP_DECIMALS;
}

export function speakLargeUsd(value) {
  if (value >= MILLION)
    return `${Math.round((value / MILLION) * MILLION_DECIMALS) / MILLION_DECIMALS} million dollars`;
  if (value >= THOUSAND) return `${Math.round(value / THOUSAND)} thousand dollars`;
  return speakUsd(value);
}

export const NOT_COMPARABLE =
  "its price can't be compared with the average tokenized price. It may track a different amount, such as a gram instead of an ounce";

export function gapText(asset) {
  if (asset.risks?.includes('gap_not_comparable')) return NOT_COMPARABLE;
  if (asset.gapPct === null) return 'Average tokenized price unavailable';
  if (Math.abs(asset.gapPct) < IN_LINE_PCT) return 'in line with the average tokenized price';
  const side = asset.gapPct > 0 ? 'above' : 'below';
  return `${roundGap(asset.gapPct)} percent ${side} the average tokenized price`;
}

export function liquidityText(asset) {
  return asset.liquidityUsd === null
    ? 'Liquidity unknown'
    : `Liquidity about ${speakLargeUsd(asset.liquidityUsd)}`;
}

export function priceText(asset) {
  return asset.priceUsd === null ? 'price unavailable' : speakPrice(asset.priceUsd);
}

export function warnings(asset) {
  const out = [];
  if (asset.gapWarning) out.push(`Warning: this token trades ${gapText(asset)}.`);
  if (asset.risks.includes('liquidity_low')) out.push('Warning: very little liquidity.');
  if (asset.risks.includes('not_listed'))
    out.push(`Warning: this is not the ${asset.name} token Earshot lists.`);
  return out;
}

export function shortAssetText(asset) {
  return `${asset.name}, ${priceText(asset)}, ${gapText(asset)}.`;
}

export function assetText(asset, { topPool = null } = {}) {
  const change = asset.change24hPct === null ? '' : `, ${speakMove(asset.change24hPct)} today`;
  const volume =
    asset.volume24hUsd === null ? '' : ` 24-hour volume ${speakLargeUsd(asset.volume24hUsd)}.`;
  const pool =
    topPool && topPool.reserveUsd !== null
      ? ` Biggest pool: ${topPool.name ?? 'unnamed'}${topPool.dex ? ` on ${topPool.dex.replace(/-/g, ' ')}` : ''}, about ${speakLargeUsd(topPool.reserveUsd)}.`
      : '';
  return [
    `${asset.name}, ${asset.symbol ?? 'token'} by ${asset.issuer}: ${priceText(asset)}${change}.`,
    `${gapText(asset)}.`,
    `${liquidityText(asset)}.${volume}${pool}`,
    ...warnings(asset),
  ].join(' ');
}

export function marketNote(data, assets = data.assets) {
  return !data.usMarketOpen && assets.some((a) => MARKET_KINDS.has(a.kind))
    ? RWA_TEXT.marketClosed
    : '';
}

export function listAnnouncement(data) {
  const lines = data.assets.map(shortAssetText);
  return [
    `${data.assets.length} stocks and real-world assets on Solana.`,
    ...lines,
    marketNote(data),
    'Say check and a name, like check NVIDIA, to hear liquidity.',
    DATA_BY,
  ]
    .filter(Boolean)
    .join(' ');
}

export function saferText(listed) {
  if (!listed) return '';
  const liquidity =
    listed.liquidityUsd === null
      ? ''
      : `, with about ${speakLargeUsd(listed.liquidityUsd)} of liquidity`;
  return `Earshot lists ${listed.name} from ${listed.issuer}${liquidity}.`;
}

export function detailAnnouncement(data) {
  return [
    assetText(data.asset, { topPool: data.topPool }),
    saferText(data.listedVersion),
    marketNote(data, [data.asset]),
    DATA_BY,
  ]
    .filter(Boolean)
    .join(' ');
}
