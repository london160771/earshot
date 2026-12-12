import { needsExtraConfirm } from './assetCheck.js';
import { BPS_SCALE, REFRESH_TOLERANCE_BPS } from './config.js';

function sameDeal(heard, fresh) {
  return (
    heard.tokenIn.mint === fresh.tokenIn.mint &&
    heard.tokenOut.mint === fresh.tokenOut.mint &&
    heard.amountIn === fresh.amountIn
  );
}

function minimumHolds(heard, fresh, toleranceBps) {
  const floor = BigInt(heard.minAmountOut) * (BPS_SCALE - toleranceBps);
  return BigInt(fresh.minAmountOut) * BPS_SCALE >= floor;
}

export function freshQuoteMatches(heard, fresh, toleranceBps = REFRESH_TOLERANCE_BPS) {
  if (!sameDeal(heard, fresh)) return false;
  if (needsExtraConfirm(fresh) && !needsExtraConfirm(heard)) return false;
  return minimumHolds(heard, fresh, toleranceBps);
}
