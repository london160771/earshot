import { createTtlCache } from '../cache.js';
import { fetchJson } from './http.js';
import { safeImageUrl } from '../core/tokenImage.js';

export const COINGECKO_BATCH_SIZE = 30;
const PRICE_TTL_MS = 30 * 1000;
const METADATA_TTL_MS = 60 * 60 * 1000;
const NETWORK = 'solana';

function chunk(items, size) {
  const out = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

function positiveNumber(text) {
  const value = Number(text);
  return Number.isFinite(value) && value > 0 ? value : null;
}

function finiteNumber(text) {
  if (text === null || text === undefined || text === '') return null;
  const value = Number(text);
  return Number.isFinite(value) ? value : null;
}

export function createCoingeckoProvider({ config, fetchImpl = fetch, now = Date.now }) {
  const priceCache = createTtlCache({ ttlMs: PRICE_TTL_MS, now });
  const metadataCache = createTtlCache({ ttlMs: METADATA_TTL_MS, now });
  const headers = { [config.keyHeader]: config.apiKey, accept: 'application/json' };

  function get(path) {
    return fetchJson(fetchImpl, `${config.baseUrl}${path}`, {
      errorCode: 'provider_unavailable',
      headers,
    });
  }

  async function fetchMissing(mints, cache, fetchBatch) {
    const missing = mints.filter((m) => cache.get(m) === undefined);
    await Promise.all(chunk(missing, COINGECKO_BATCH_SIZE).map(fetchBatch));
  }

  async function fetchPriceBatch(batch) {
    const body = await get(
      `/onchain/simple/networks/${NETWORK}/token_price/${batch.join(',')}?include_24hr_price_change=true`,
    );
    const prices = body?.data?.attributes?.token_prices ?? {};
    const changes = body?.data?.attributes?.h24_price_change_percentage ?? {};
    for (const mint of batch) {
      priceCache.set(mint, {
        priceUsd: positiveNumber(prices[mint]),
        change24hPct: finiteNumber(changes[mint]),
        fetchedAt: now(),
      });
    }
  }

  async function fetchMetadataBatch(batch) {
    const body = await get(`/onchain/networks/${NETWORK}/tokens/multi/${batch.join(',')}`);
    const found = new Map((body?.data ?? []).map((t) => [t.attributes?.address, t.attributes]));
    for (const mint of batch) {
      const attrs = found.get(mint);
      metadataCache.set(mint, {
        name: attrs?.name ?? null,
        symbol: attrs?.symbol ?? null,
        decimals: Number.isInteger(attrs?.decimals) ? attrs.decimals : null,
        imageUrl: safeImageUrl(attrs?.image_url),
      });
    }
  }

  return {
    async getPrices(mints) {
      await fetchMissing(mints, priceCache, fetchPriceBatch);
      return Object.fromEntries(mints.map((m) => [m, priceCache.get(m)?.value ?? null]));
    },
    async getMetadata(mints) {
      await fetchMissing(mints, metadataCache, fetchMetadataBatch);
      return Object.fromEntries(mints.map((m) => [m, metadataCache.get(m)?.value ?? null]));
    },
  };
}
