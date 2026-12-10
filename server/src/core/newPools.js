import { safeImageUrl } from './tokenImage.js';

export const MAX_NEW_POOLS = 20;

function numberOrNull(value) {
  const number = Number(value);
  return value !== null && value !== undefined && Number.isFinite(number) ? number : null;
}

export function collectNewPools(body) {
  const tokens = new Map(
    (body?.included ?? []).filter((i) => i.type === 'token').map((i) => [i.id, i.attributes]),
  );
  const pools = [];
  for (const pool of body?.data ?? []) {
    const attributes = pool.attributes ?? {};
    const base = tokens.get(pool.relationships?.base_token?.data?.id);
    const quote = tokens.get(pool.relationships?.quote_token?.data?.id);
    if (!attributes.address || !base?.address || !attributes.pool_created_at) continue;
    pools.push({
      pool: attributes.address,
      mint: base.address,
      symbol: base.symbol ?? null,
      name: base.name ?? null,
      imageUrl: safeImageUrl(base.image_url),
      quoteSymbol: quote?.symbol ?? null,
      liquidityUsd: numberOrNull(attributes.reserve_in_usd),
      createdAt: attributes.pool_created_at,
      dex: pool.relationships?.dex?.data?.id ?? null,
    });
  }
  return pools.slice(0, MAX_NEW_POOLS);
}
