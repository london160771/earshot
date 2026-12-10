const HOUR_MS = 60 * 60 * 1000;

export const RANGE_SPAN_MS = Object.freeze({
  day: 24 * HOUR_MS,
  week: 7 * 24 * HOUR_MS,
  month: 30 * 24 * HOUR_MS,
});

function poolFacts(pool) {
  const attributes = pool?.attributes ?? {};
  return {
    address: attributes.address ?? null,
    createdAt: Date.parse(attributes.pool_created_at ?? ''),
    volume: Number(attributes.volume_usd?.h24 ?? 0) || 0,
  };
}

export function chooseChartPool(pools, range, now) {
  const facts = pools.map(poolFacts).filter((p) => p.address);
  if (facts.length === 0) return null;
  const rangeStart = now - RANGE_SPAN_MS[range];
  const oldEnough = facts.filter((p) => Number.isFinite(p.createdAt) && p.createdAt <= rangeStart);
  if (oldEnough.length > 0)
    return oldEnough.reduce((a, b) => (b.volume > a.volume ? b : a)).address;
  const dated = facts.filter((p) => Number.isFinite(p.createdAt));
  if (dated.length > 0) return dated.reduce((a, b) => (b.createdAt < a.createdAt ? b : a)).address;
  return facts[0].address;
}
