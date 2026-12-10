const PERCENT = 100;

export const ALERT_DEFAULTS = Object.freeze({
  thresholdPct: 3,
  windowMs: 15 * 60 * 1000,
});

export function detectMoves(history, samples, { now, thresholdPct, windowMs }) {
  const next = { ...history };
  const alerts = [];
  for (const { mint, priceUsd } of samples) {
    if (!(priceUsd > 0)) continue;
    const recent = (next[mint] ?? []).filter((s) => s.t >= now - windowMs);
    const baseline = recent[0];
    const changePct = baseline ? ((priceUsd - baseline.priceUsd) / baseline.priceUsd) * PERCENT : 0;
    if (baseline && Math.abs(changePct) >= thresholdPct) {
      alerts.push({
        mint,
        direction: changePct > 0 ? 'up' : 'down',
        changePct,
        sinceMs: now - baseline.t,
      });
      next[mint] = [{ t: now, priceUsd }];
    } else {
      next[mint] = [...recent, { t: now, priceUsd }];
    }
  }
  return { history: next, alerts };
}
