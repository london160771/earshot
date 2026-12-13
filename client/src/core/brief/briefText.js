import { listNames, speakMove, speakUsd, tokenName } from '../summary/speakable.js';

export const MAX_BRIEF_WORDS = 150;
const TOP_COUNT = 3;
const ASSET_COUNT = 2;
const SAME_USD = 0.01;
const DAY_FORMAT = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  timeZone: 'UTC',
});
const WEEKDAY_FORMAT = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' });

const asDate = (day) => new Date(`${day}T00:00:00Z`);

export function localDay(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function biggest(items, changeOf, count = TOP_COUNT) {
  return items
    .filter((item) => Number.isFinite(changeOf(item)))
    .sort((a, b) => Math.abs(changeOf(b)) - Math.abs(changeOf(a)))
    .slice(0, count);
}

function sinceLast(totalUsd, lastBrief) {
  const diff = totalUsd - lastBrief.totalUsd;
  const day = WEEKDAY_FORMAT.format(asDate(lastBrief.date));
  if (Math.abs(diff) < SAME_USD) return `That is the same as at your last brief on ${day}.`;
  return `That is ${diff > 0 ? 'up' : 'down'} ${speakUsd(Math.abs(diff))} since your last brief on ${day}.`;
}

function walletLines({ wallet, lastBrief, signedIn }) {
  if (!wallet) return ['No wallet to brief yet.'];
  if (wallet.pricing !== 'ok') return ['Wallet prices are unavailable right now.'];
  const lines = [`Your wallet is worth ${speakUsd(wallet.totalUsd)}.`];
  if (lastBrief && Number.isFinite(lastBrief.totalUsd))
    lines.push(sinceLast(wallet.totalUsd, lastBrief));
  else if (signedIn) lines.push('This is your first brief.');
  const [top] = biggest(wallet.holdings, (h) => h.change24hPct);
  if (top) lines.push(`Biggest move: ${tokenName(top)}, ${speakMove(top.change24hPct)} today.`);
  return lines;
}

function movesLine(label, items) {
  return `${label}: ${listNames(items.map((i) => `${i.name} ${speakMove(i.change)}`))}.`;
}

function streakLine(streak, signedIn) {
  if (!signedIn) return 'Sign in to keep a daily streak.';
  if (!streak) return 'Your streak is paused because saved data is unavailable.';
  return streak.days === 1 ? 'Day 1 of your streak.' : `Streak: ${streak.days} days in a row.`;
}

export function buildBrief({
  day,
  wallet,
  lastBrief,
  watchMoves,
  movers,
  assets = [],
  streak,
  signedIn,
}) {
  const lines = [`Your Morning Earful for ${DAY_FORMAT.format(asDate(day))}.`];
  lines.push(...walletLines({ wallet, lastBrief, signedIn }));
  const watched = biggest(watchMoves, (m) => m.change);
  if (watched.length) lines.push(movesLine('Watchlist', watched));
  const stocks = biggest(assets, (a) => a.change, ASSET_COUNT);
  if (stocks.length) lines.push(movesLine('Stocks and real-world assets', stocks));
  if (movers === null) lines.push('Market movers are unavailable right now.');
  else {
    const top = biggest(movers, (m) => m.change);
    if (top.length) lines.push(movesLine('Top Solana movers today', top));
  }
  lines.push(streakLine(streak, signedIn), 'Prices from CoinGecko.');
  return lines.join(' ');
}

export function wordCount(text) {
  return text.split(/\s+/).filter(Boolean).length;
}
