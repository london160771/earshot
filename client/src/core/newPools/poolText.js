import { speakUsd, tokenName } from '../summary/speakable.js';

export const RADAR = Object.freeze({ pollMs: 60 * 1000, spokenMax: 3, listedMax: 10 });
export const RADAR_ON =
  'New pool radar on. New pools are very risky and many are scams. Earshot never buys from the radar.';
export const RADAR_OFF = 'New pool radar off.';
export const NO_POOLS = 'No new Solana pools right now.';

const MINUTE_MS = 60 * 1000;
const HOUR_MINUTES = 60;

function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

export function speakAge(createdAt, now) {
  const minutes = Math.max(0, Math.floor((now - Date.parse(createdAt)) / MINUTE_MS));
  if (minutes < 1) return 'less than a minute old';
  if (minutes < HOUR_MINUTES) return `${plural(minutes, 'minute')} old`;
  return `${plural(Math.floor(minutes / HOUR_MINUTES), 'hour')} old`;
}

export function poolLabel(pool) {
  const name = tokenName(pool);
  const full = pool.name && pool.name !== name ? `, ${pool.name}` : '';
  const pair = pool.quoteSymbol ? `, paired with ${pool.quoteSymbol}` : '';
  return `${name}${full}${pair}`;
}

export function describePool(pool, now) {
  const liquidity =
    pool.liquidityUsd === null ? 'Liquidity unknown' : `Liquidity ${speakUsd(pool.liquidityUsd)}`;
  const age = speakAge(pool.createdAt, now);
  return `${poolLabel(pool)}. ${liquidity}. ${age[0].toUpperCase()}${age.slice(1)}.`;
}

export function freshPools(pools, seen) {
  return pools.filter((p) => !seen.has(p.pool));
}

export function radarAnnouncement(pools, now) {
  if (pools.length === 0) return NO_POOLS;
  const spoken = pools.slice(0, RADAR.spokenMax).map((p) => `New pool: ${describePool(p, now)}`);
  const more = pools.length - spoken.length;
  if (more > 0) spoken.push(`And ${plural(more, 'more new pool')}.`);
  return `${spoken.join(' ')} Data by CoinGecko.`;
}
