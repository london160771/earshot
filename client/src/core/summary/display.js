import { tokenName } from './speakable.js';

export const ALLOCATION_SLOTS = 4;
const PERCENT = 100;

const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function displayUsd(value) {
  return usd.format(value);
}

export function allocation(holdings, slots = ALLOCATION_SLOTS) {
  const priced = holdings
    .filter((h) => h.valueUsd !== null && h.valueUsd > 0)
    .sort((a, b) => b.valueUsd - a.valueUsd);
  const total = priced.reduce((sum, h) => sum + h.valueUsd, 0);
  if (total <= 0) return [];
  const named = priced.slice(0, slots).map((h) => ({
    name: tokenName(h),
    pct: (h.valueUsd / total) * PERCENT,
  }));
  const rest = priced.slice(slots).reduce((sum, h) => sum + h.valueUsd, 0);
  return rest > 0 ? [...named, { name: 'Other', pct: (rest / total) * PERCENT }] : named;
}

export function displayPct(pct) {
  return pct >= 1 || pct === 0 ? `${Math.round(pct)}%` : '<1%';
}
