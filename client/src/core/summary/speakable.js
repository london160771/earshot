const STALE_PRICE_SECONDS = 300;
const SECONDS_PER_MINUTE = 60;
const MAX_NAMED = 3;
const LARGE_AMOUNT = 1000;
const SMALL_AMOUNT_SIGNIFICANT = 3;
const MOVE_FLAT_PCT = 0.05;
const MOVE_ONE_DECIMAL_BELOW = 10;
const ONE_DOLLAR = 1;
const CENTS_PER_DOLLAR = 100;
const MIN_SPOKEN_USD = 0.01;
const MINT_TAIL = 4;
const PRICE_SIGNIFICANT = 1;
const MAX_PRICE_DECIMALS = 20;

export { STALE_PRICE_SECONDS, MAX_NAMED };

const usdWithCents = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const usdWhole = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

export function speakUsd(value) {
  if (value < MIN_SPOKEN_USD) return 'less than 1 cent';
  if (value < ONE_DOLLAR) {
    const cents = Math.round(value * CENTS_PER_DOLLAR);
    return cents === 1 ? '1 cent' : `${cents} cents`;
  }
  return value >= LARGE_AMOUNT ? usdWhole.format(value) : usdWithCents.format(value);
}

export function speakAmount(uiAmount) {
  const value = Number(uiAmount);
  if (value >= LARGE_AMOUNT) return Math.round(value).toLocaleString('en-US');
  if (value >= ONE_DOLLAR) return String(Math.round(value * CENTS_PER_DOLLAR) / CENTS_PER_DOLLAR);
  if (value === 0) return '0';
  return String(Number(value.toPrecision(SMALL_AMOUNT_SIGNIFICANT)));
}

export function speakMove(pct) {
  if (Math.abs(pct) < MOVE_FLAT_PCT) return 'flat';
  const size = Math.abs(pct);
  const rounded = size < MOVE_ONE_DECIMAL_BELOW ? Math.round(size * 10) / 10 : Math.round(size);
  return `${pct > 0 ? 'up' : 'down'} ${rounded} percent`;
}

export function tokenName(holding) {
  const symbol = (holding.symbol ?? '').replace(/[^\p{L}\p{N}]/gu, '');
  if (symbol) return symbol;
  if (holding.name) return holding.name;
  return `token ending in ${holding.mint.slice(-MINT_TAIL)}`;
}

export function listNames(names) {
  const shown = names.slice(0, MAX_NAMED);
  const extra = names.length - shown.length;
  const joined =
    shown.length <= 1 ? shown.join('') : `${shown.slice(0, -1).join(', ')} and ${shown.at(-1)}`;
  return extra > 0 ? `${shown.join(', ')}, and ${extra} more` : joined;
}

export function minutesOld(seconds) {
  const minutes = Math.round(seconds / SECONDS_PER_MINUTE);
  return minutes === 1 ? '1 minute' : `${minutes} minutes`;
}

export function speakPrice(value) {
  if (value >= MIN_SPOKEN_USD)
    return value >= LARGE_AMOUNT ? usdWhole.format(value) : usdWithCents.format(value);
  const decimals = Math.min(MAX_PRICE_DECIMALS, PRICE_SIGNIFICANT - Math.floor(Math.log10(value)));
  return `$${value.toFixed(decimals).replace(/0+$/, '')}`;
}
