function number(value) {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function onchainFields(body) {
  const attrs = body?.data?.attributes ?? {};
  return (mint) => ({
    priceUsd: number(attrs.token_prices?.[mint]),
    change24hPct: number(attrs.h24_price_change_percentage?.[mint]),
    liquidityUsd: number(attrs.total_reserve_in_usd?.[mint]),
    volume24hUsd: number(attrs.h24_volume_usd?.[mint]),
  });
}

export function rwaReferences(body) {
  const rows = Array.isArray(body) ? body : [];
  return new Map(rows.map((r) => [r.id, number(r.tokenized_market_data?.current_price)]));
}

export function coinReferences(body) {
  return new Map(Object.entries(body ?? {}).map(([id, row]) => [id, number(row?.usd)]));
}

export function solanaVersions(body) {
  return (body?.tokens ?? [])
    .filter((t) => typeof t.platforms?.solana === 'string')
    .map((t) => ({
      mint: t.platforms.solana,
      symbol: typeof t.symbol === 'string' ? t.symbol.toUpperCase() : null,
      issuer: t.issuer_details?.name ?? 'an unknown issuer',
    }));
}

export function topPool(pools) {
  let best = null;
  for (const pool of pools) {
    const attrs = pool?.attributes ?? {};
    const reserveUsd = number(attrs.reserve_in_usd);
    if (reserveUsd === null || (best && best.reserveUsd >= reserveUsd)) continue;
    best = {
      name: attrs.name ?? null,
      dex: pool.relationships?.dex?.data?.id ?? null,
      reserveUsd,
      volume24hUsd: number(attrs.volume_usd?.h24),
    };
  }
  return best;
}
