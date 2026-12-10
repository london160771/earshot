import { tokenName } from '../summary/speakable.js';
import { SOL_FEE_RESERVE_LAMPORTS, STABLE_MINTS, USD_DECIMALS } from './config.js';
import { parseUnits } from './units.js';

const MICRO = 1_000_000;

export function spendable(holding) {
  const balance = BigInt(holding.amount);
  const reserve = holding.native ? SOL_FEE_RESERVE_LAMPORTS : 0n;
  return balance > reserve ? balance - reserve : 0n;
}

function fromUsd(value, holding, priceUsd) {
  const usdMicros = parseUnits(value, USD_DECIMALS);
  if (usdMicros === null) return null;
  if (STABLE_MINTS.has(holding.mint)) return parseUnits(value, holding.decimals);
  const priceMicros = BigInt(Math.round(priceUsd * MICRO));
  if (priceMicros <= 0n) return null;
  return (usdMicros * 10n ** BigInt(holding.decimals)) / priceMicros;
}

export function amountInBaseUnits(amount, holding) {
  const name = tokenName(holding);
  const available = spendable(holding);
  let value;
  if (amount.kind === 'all') value = available;
  else if (amount.kind === 'fraction') value = available / 2n;
  else if (amount.kind === 'usd') {
    if (!STABLE_MINTS.has(holding.mint) && !(holding.priceUsd > 0)) {
      return {
        ok: false,
        message: `Price unavailable for ${name}, so I can't turn dollars into ${name}.`,
      };
    }
    value = fromUsd(amount.value, holding, holding.priceUsd);
  } else value = parseUnits(amount.value, holding.decimals);

  if (value === null) {
    return { ok: false, message: `${name} can't be split that finely. Say the amount again.` };
  }
  if (value <= 0n) {
    return { ok: false, message: `You don't have enough ${name} to swap. Nothing was sent.` };
  }
  return { ok: true, amount: value };
}
