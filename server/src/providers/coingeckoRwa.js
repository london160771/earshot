import { createTtlCache } from '../cache.js';
import { usMarketOpen } from '../core/marketHours.js';
import { RWA_RISKS, assetRisks, gapNeedsWarning, referenceGapPct } from '../core/rwaRisk.js';
import { EarshotError } from '../errors.js';
import { REFERENCE_SOURCES, RWA_ASSETS, rwaAssetByMint } from '../rwaAssets.js';
import { fetchJson } from './http.js';
import {
  coinReferences,
  onchainFields,
  rwaReferences,
  solanaVersions,
  topPool,
} from './rwaParse.js';

const NETWORK = 'solana';
const RWA_TTL_MS = 60 * 1000;
const VERSIONS_TTL_MS = 60 * 60 * 1000;
const LIST_KEY = 'rwa';
const VERSIONS_KEY = 'versions';
const ONCHAIN_FIELDS =
  'include_24hr_price_change=true&include_total_reserve_in_usd=true&include_24hr_vol=true';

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

function view({ asset, mint, symbol, issuer, listed, live, referenceUsd, imageUrl }) {
  const gapPct = referenceGapPct(live.priceUsd, referenceUsd);
  const risks = assetRisks({ gapPct, liquidityUsd: live.liquidityUsd });
  return {
    mint,
    name: asset.name,
    symbol,
    kind: asset.kind,
    issuer,
    listed,
    imageUrl,
    ...live,
    referenceUsd,
    gapPct,
    gapWarning: gapNeedsWarning(gapPct),
    risks: listed ? risks : [RWA_RISKS.notListed, ...risks],
  };
}

export function createCoingeckoRwa({ config, coingecko, fetchImpl = fetch, now = Date.now }) {
  const listCache = createTtlCache({ ttlMs: RWA_TTL_MS, now });
  const poolCache = createTtlCache({ ttlMs: RWA_TTL_MS, now });
  const versionCache = createTtlCache({ ttlMs: VERSIONS_TTL_MS, now });
  const otherCache = createTtlCache({ ttlMs: RWA_TTL_MS, now });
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
      settled(get(`/onchain/simple/networks/${NETWORK}/token_price/${mints}?${ONCHAIN_FIELDS}`)),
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
    const assets = RWA_ASSETS.map((asset) =>
      view({
        asset,
        mint: asset.mint,
        symbol: asset.symbol,
        issuer: asset.issuer,
        listed: true,
        live: fields(asset.mint),
        referenceUsd: references.get(asset.referenceId) ?? null,
        imageUrl: meta[asset.mint]?.imageUrl ?? null,
      }),
    );
    return { assets, references };
  }

  async function snapshot() {
    const cached = listCache.get(LIST_KEY);
    if (cached) return cached.value;
    const next = await load();
    listCache.set(LIST_KEY, next);
    return next;
  }

  async function versions() {
    const cached = versionCache.get(VERSIONS_KEY);
    if (cached) return cached.value;
    const rwaAssets = RWA_ASSETS.filter((a) => a.referenceSource === REFERENCE_SOURCES.rwa);
    const bodies = await Promise.all(
      rwaAssets.map((a) => settled(get(`/rwas/${a.referenceId}?tokens=true`))),
    );
    const map = new Map();
    bodies.forEach((body, i) => {
      for (const version of solanaVersions(body.value)) {
        if (!rwaAssetByMint(version.mint))
          map.set(version.mint, { ...version, asset: rwaAssets[i] });
      }
    });
    if (bodies.every((b) => b.ok)) versionCache.set(VERSIONS_KEY, map);
    return map;
  }

  async function otherVersion(found) {
    const cached = otherCache.get(found.mint);
    if (cached) return cached.value;
    const [{ references }, onchain] = await Promise.all([
      snapshot(),
      settled(
        get(`/onchain/simple/networks/${NETWORK}/token_price/${found.mint}?${ONCHAIN_FIELDS}`),
      ),
    ]);
    const result = view({
      asset: found.asset,
      mint: found.mint,
      symbol: found.symbol,
      issuer: found.issuer,
      listed: false,
      live: onchainFields(onchain.value)(found.mint),
      referenceUsd: references.get(found.asset.referenceId) ?? null,
      imageUrl: null,
    });
    otherCache.set(found.mint, result);
    return result;
  }

  async function pools(mint) {
    const cached = poolCache.get(mint);
    if (cached) return cached.value;
    const body = await get(`/onchain/networks/${NETWORK}/tokens/${mint}/pools?page=1`);
    const best = topPool(Array.isArray(body?.data) ? body.data : []);
    poolCache.set(mint, best);
    return best;
  }

  async function assetFor(mint) {
    const listed = rwaAssetByMint(mint);
    const { assets } = await snapshot();
    if (listed) return { asset: assets.find((a) => a.mint === mint), listedVersion: null };
    const found = (await versions()).get(mint);
    if (!found) return null;
    return {
      asset: await otherVersion(found),
      listedVersion: assets.find((a) => a.mint === found.asset.mint) ?? null,
    };
  }

  return {
    async list() {
      const { assets } = await snapshot();
      return { asOf: new Date(now()).toISOString(), usMarketOpen: usMarketOpen(now()), assets };
    },

    async isKnown(mint) {
      if (rwaAssetByMint(mint)) return true;
      try {
        return (await versions()).has(mint);
      } catch {
        return false;
      }
    },

    async detail(mint) {
      const [found, pool] = await Promise.all([assetFor(mint), settled(pools(mint))]);
      if (!found) throw new EarshotError('unknown_token');
      return {
        asOf: new Date(now()).toISOString(),
        usMarketOpen: usMarketOpen(now()),
        asset: found.asset,
        topPool: pool.value,
        listedVersion: found.listedVersion,
      };
    },
  };
}
