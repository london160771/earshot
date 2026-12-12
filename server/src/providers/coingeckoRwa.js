import { createTtlCache } from '../cache.js';
import { usMarketOpen } from '../core/marketHours.js';
import { assetRisks, gapNeedsWarning, referenceGapPct } from '../core/rwaRisk.js';
import { EarshotError } from '../errors.js';
import { REFERENCE_SOURCES, RWA_ASSETS, rwaAssetByMint } from '../rwaAssets.js';
import { fetchJson } from './http.js';

const NETWORK = 'solana';
const RWA_TTL_MS = 60 * 1000;
const LIST_KEY = 'rwa';

function number(value) {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function idsFor(source) {
  return RWA_ASSETS.filter((a) => a.referenceSource === source).map((a) => a.referenceId);
}

async function settled(promise) {
  try {
    return { ok: true, value: await promise };
  } catch {
    return { ok: false, value: null };
  }
}

function onchainFields(body) {
  const attrs = body?.data?.attributes ?? {};
  return (mint) => ({
    priceUsd: number(attrs.token_prices?.[mint]),
    change24hPct: number(attrs.h24_price_change_percentage?.[mint]),
    liquidityUsd: number(attrs.total_reserve_in_usd?.[mint]),
    volume24hUsd: number(attrs.h24_volume_usd?.[mint]),
  });
}

function rwaReferences(body) {
  const rows = Array.isArray(body) ? body : [];
  return new Map(rows.map((r) => [r.id, number(r.tokenized_market_data?.current_price)]));
}

function coinReferences(body) {
  return new Map(Object.entries(body ?? {}).map(([id, row]) => [id, number(row?.usd)]));
}

function topPool(pools) {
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

export function createCoingeckoRwa({ config, coingecko, fetchImpl = fetch, now = Date.now }) {
  const listCache = createTtlCache({ ttlMs: RWA_TTL_MS, now });
  const poolCache = createTtlCache({ ttlMs: RWA_TTL_MS, now });
  const headers = { [config.keyHeader]: config.apiKey, accept: 'application/json' };

  function get(path) {
    return fetchJson(fetchImpl, `${config.baseUrl}${path}`, {
      errorCode: 'provider_unavailable',
      headers,
    });
  }

  async function images() {
    try {
      return await coingecko.getMetadata(RWA_ASSETS.map((a) => a.mint));
    } catch {
      return {};
    }
  }

  async function load() {
    const mints = RWA_ASSETS.map((a) => a.mint).join(',');
    const [onchain, rwa, coin, meta] = await Promise.all([
      settled(
        get(
          `/onchain/simple/networks/${NETWORK}/token_price/${mints}?include_24hr_price_change=true&include_total_reserve_in_usd=true&include_24hr_vol=true`,
        ),
      ),
      settled(get(`/rwas/markets?ids=${idsFor(REFERENCE_SOURCES.rwa).join(',')}&precision=full`)),
      settled(
        get(
          `/simple/price?ids=${idsFor(REFERENCE_SOURCES.coin).join(',')}&vs_currencies=usd&precision=full`,
        ),
      ),
      images(),
    ]);
    if (!onchain.ok && !rwa.ok && !coin.ok) throw new EarshotError('provider_unavailable');
    const fields = onchainFields(onchain.value);
    const references = new Map([...rwaReferences(rwa.value), ...coinReferences(coin.value)]);
    return RWA_ASSETS.map((asset) => {
      const live = fields(asset.mint);
      const referenceUsd = references.get(asset.referenceId) ?? null;
      const gapPct = referenceGapPct(live.priceUsd, referenceUsd);
      return {
        mint: asset.mint,
        name: asset.name,
        symbol: asset.symbol,
        kind: asset.kind,
        issuer: asset.issuer,
        imageUrl: meta[asset.mint]?.imageUrl ?? null,
        ...live,
        referenceUsd,
        gapPct,
        gapWarning: gapNeedsWarning(gapPct),
        risks: assetRisks({ gapPct, liquidityUsd: live.liquidityUsd }),
      };
    });
  }

  async function assets() {
    const cached = listCache.get(LIST_KEY);
    if (cached) return cached.value;
    const list = await load();
    listCache.set(LIST_KEY, list);
    return list;
  }

  async function pools(mint) {
    const cached = poolCache.get(mint);
    if (cached) return cached.value;
    const body = await get(`/onchain/networks/${NETWORK}/tokens/${mint}/pools?page=1`);
    const best = topPool(Array.isArray(body?.data) ? body.data : []);
    poolCache.set(mint, best);
    return best;
  }

  return {
    async list() {
      return {
        asOf: new Date(now()).toISOString(),
        usMarketOpen: usMarketOpen(now()),
        assets: await assets(),
      };
    },

    async detail(mint) {
      if (!rwaAssetByMint(mint)) throw new EarshotError('unknown_token');
      const [list, pool] = await Promise.all([assets(), settled(pools(mint))]);
      return {
        asOf: new Date(now()).toISOString(),
        usMarketOpen: usMarketOpen(now()),
        asset: list.find((a) => a.mint === mint),
        topPool: pool.value,
      };
    },
  };
}
