import {
  MAX_NAMED,
  STALE_PRICE_SECONDS,
  listNames,
  minutesOld,
  speakAmount,
  speakMove,
  speakUsd,
  tokenName,
} from './speakable.js';

function countPhrase(count) {
  return count === 1 ? '1 token' : `${count} tokens`;
}

function biggestMove(priced) {
  const moving = priced.filter((h) => h.change24hPct !== null);
  if (moving.length === 0) return null;
  return moving.reduce((best, h) =>
    Math.abs(h.change24hPct) > Math.abs(best.change24hPct) ? h : best,
  );
}

export function buildWalletSummary(wallet, { includeAttribution = false } = {}) {
  const sentences = [];
  if (wallet.isDemo) sentences.push('This is the demo wallet.');
  const { holdings } = wallet;
  if (holdings.length === 0) {
    sentences.push('This wallet holds no tokens.');
    return sentences.join(' ');
  }

  const priced = holdings.filter((h) => h.valueUsd !== null);
  const unpriced = holdings.filter((h) => h.valueUsd === null);

  if (wallet.pricing === 'unavailable' || priced.length === 0) {
    sentences.push(`This wallet holds ${countPhrase(holdings.length)}.`);
    sentences.push(
      wallet.pricing === 'unavailable'
        ? "Prices are unavailable right now, so I can't give a total."
        : "Price unavailable for every token, so I can't give a total.",
    );
    const balances = holdings
      .slice(0, MAX_NAMED)
      .map((h) => `${speakAmount(h.uiAmount)} ${tokenName(h)}`);
    sentences.push(`Balances: ${listNames(balances)}.`);
  } else {
    sentences.push(
      `This wallet holds ${countPhrase(holdings.length)}, worth about ${speakUsd(wallet.totalUsd)} in total.`,
    );
    const largest = priced
      .slice(0, MAX_NAMED)
      .map((h) => `${tokenName(h)} ${speakUsd(h.valueUsd)}`);
    sentences.push(`Largest: ${listNames(largest)}.`);
    const mover = biggestMove(priced);
    if (mover)
      sentences.push(`Biggest move today: ${tokenName(mover)} ${speakMove(mover.change24hPct)}.`);
    if (unpriced.length > 0) {
      sentences.push(`Price unavailable for ${listNames(unpriced.map(tokenName))}.`);
    }
    const oldest = Math.max(...priced.map((h) => h.priceAgeSeconds ?? 0));
    if (oldest > STALE_PRICE_SECONDS) sentences.push(`Prices are ${minutesOld(oldest)} old.`);
  }

  const assets = holdings.filter((h) => h.assetKind);
  if (assets.length > 0) {
    const named = assets.map((h) =>
      h.valueUsd === null ? tokenName(h) : `${tokenName(h)} ${speakUsd(h.valueUsd)}`,
    );
    sentences.push(`Tokenized stocks and real-world assets: ${listNames(named)}.`);
  }
  if (includeAttribution) sentences.push('Prices from CoinGecko.');
  return sentences.join(' ');
}

export function buildHoldingSentence(holding, query) {
  if (!holding) return `You don't hold ${query.toUpperCase()} in this wallet.`;
  const name = tokenName(holding);
  const amount = `${speakAmount(holding.uiAmount)} ${name}`;
  if (holding.valueUsd === null) return `You hold ${amount}. Price unavailable.`;
  return `You hold ${amount}, worth about ${speakUsd(holding.valueUsd)}.`;
}
