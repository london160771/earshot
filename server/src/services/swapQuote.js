import { formatUnits } from '../core/units.js';
import { EarshotError } from '../errors.js';
import { SOL_DECIMALS, WSOL_MINT } from '../providers/solana.js';

export const SOL_FEE_RESERVE_LAMPORTS = 10_000_000n;
export const HIGH_PRICE_IMPACT_PCT = 5;
const PERCENT = 100;
const MAX_AMOUNT_DIGITS = 20;
const ORDER_ERRORS = Object.freeze({
  1: "You don't have enough of that token. Nothing was sent.",
  2: "You don't have enough SOL for the network fee. Nothing was sent.",
});

export function parseAmountIn(value) {
  if (typeof value !== 'string' || !/^\d+$/.test(value) || value.length > MAX_AMOUNT_DIGITS) {
    throw new EarshotError('command_not_understood', {
      message: 'That amount is not valid.',
      nextAction: 'Say the amount again.',
    });
  }
  const amount = BigInt(value);
  if (amount <= 0n) {
    throw new EarshotError('command_not_understood', {
      message: 'The amount must be more than zero.',
      nextAction: 'Say the amount again.',
    });
  }
  return amount;
}

export function heldAmount(holdings, mint) {
  if (mint === WSOL_MINT) return { amount: BigInt(holdings.lamports), decimals: SOL_DECIMALS };
  const token = holdings.tokens.find((t) => t.mint === mint);
  return token ? { amount: BigInt(token.amount), decimals: token.decimals } : null;
}

export function assertCovered({ held, amountIn, mintIn, symbol }) {
  if (!held) {
    throw new EarshotError('insufficient_balance', {
      message: `You don't have any ${symbol}. Nothing was sent.`,
    });
  }
  const isSol = mintIn === WSOL_MINT;
  const spendable = held.amount - (isSol ? SOL_FEE_RESERVE_LAMPORTS : 0n);
  if (amountIn <= spendable) return;
  const reserveNote =
    isSol && amountIn <= held.amount
      ? ` Earshot keeps ${formatUnits(SOL_FEE_RESERVE_LAMPORTS, SOL_DECIMALS)} SOL for network fees.`
      : '';
  throw new EarshotError('insufficient_balance', {
    message: `You only have ${formatUnits(held.amount, held.decimals)} ${symbol}.${reserveNote} Nothing was sent.`,
  });
}

export function assertOrderBuilt(order) {
  if (order.transaction) return;
  const message = ORDER_ERRORS[order.errorCode];
  if (message) throw new EarshotError('insufficient_balance', { message });
  throw new EarshotError('provider_unavailable', {
    message: 'Jupiter could not build this swap right now.',
  });
}

export function priceImpactPercent(order) {
  const fraction = Number(order.priceImpactPct);
  return Number.isFinite(fraction) ? Math.abs(fraction) * PERCENT : null;
}

export function networkFeeLamports(order) {
  if (!order.transaction) return null;
  const parts = [
    order.signatureFeeLamports,
    order.prioritizationFeeLamports,
    order.rentFeeLamports,
  ];
  return parts
    .reduce((sum, part) => sum + BigInt(Number.isInteger(part) ? part : 0), 0n)
    .toString();
}

export function valueUsd(amount, decimals, price) {
  const priceUsd = price?.priceUsd ?? null;
  return priceUsd === null ? null : Number(formatUnits(amount, decimals)) * priceUsd;
}

export function tokenInfo(mint, meta, fallbackDecimals) {
  if (mint === WSOL_MINT) return { mint, symbol: 'SOL', name: 'Solana', decimals: SOL_DECIMALS };
  const decimals = fallbackDecimals ?? meta?.decimals ?? null;
  if (decimals === null) {
    throw new EarshotError('unknown_token', {
      message: "I couldn't read that token's details, so I won't trade it.",
    });
  }
  return { mint, symbol: meta?.symbol ?? null, name: meta?.name ?? null, decimals };
}

export async function orEmpty(promise) {
  try {
    return await promise;
  } catch {
    return {};
  }
}
