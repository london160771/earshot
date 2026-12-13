export const RWA_LIMITS = Object.freeze({
  gapWarnPct: 2,
  gapConfirmPct: 5,
  minLiquidityUsd: 50_000,
  maxPoolSharePct: 2,
  notComparablePct: 50,
});

export const RWA_RISKS = Object.freeze({
  gapWide: 'gap_wide',
  gapUnknown: 'gap_unknown',
  gapNotComparable: 'gap_not_comparable',
  notListed: 'not_listed',
  liquidityLow: 'liquidity_low',
  liquidityUnknown: 'liquidity_unknown',
  tradeLarge: 'trade_large',
  tradeShareUnknown: 'trade_share_unknown',
});

const PERCENT = 100;

function positive(value) {
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function referenceGapPct(priceUsd, referenceUsd) {
  const price = positive(priceUsd);
  const reference = positive(referenceUsd);
  if (price === null || reference === null) return null;
  return ((price - reference) / reference) * PERCENT;
}

export function poolSharePct(tradeUsd, poolUsd) {
  const trade = positive(tradeUsd);
  const pool = positive(poolUsd);
  if (trade === null || pool === null) return null;
  return (trade / pool) * PERCENT;
}

export function assetRisks({ gapPct, liquidityUsd }, limits = RWA_LIMITS) {
  const risks = [];
  if (gapPct === null) risks.push(RWA_RISKS.gapUnknown);
  else if (Math.abs(gapPct) > limits.notComparablePct) risks.push(RWA_RISKS.gapNotComparable);
  else if (Math.abs(gapPct) > limits.gapConfirmPct) risks.push(RWA_RISKS.gapWide);
  if (positive(liquidityUsd) === null) risks.push(RWA_RISKS.liquidityUnknown);
  else if (liquidityUsd < limits.minLiquidityUsd) risks.push(RWA_RISKS.liquidityLow);
  return risks;
}

export function tradeRisks({ sharePct }, limits = RWA_LIMITS) {
  if (sharePct === null) return [RWA_RISKS.tradeShareUnknown];
  return sharePct > limits.maxPoolSharePct ? [RWA_RISKS.tradeLarge] : [];
}

export function gapNeedsWarning(gapPct, limits = RWA_LIMITS) {
  return (
    gapPct !== null &&
    Math.abs(gapPct) > limits.gapWarnPct &&
    Math.abs(gapPct) <= limits.notComparablePct
  );
}
