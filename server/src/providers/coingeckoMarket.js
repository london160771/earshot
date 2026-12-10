import { createTtlCache } from '../cache.js';
import { chooseChartPool } from '../core/chartPool.js';
import { collectNewPools } from '../core/newPools.js';
import { EarshotError } from '../errors.js';
import { fetchJson } from './http.js';
import { safeImageUrl } from '../core/tokenImage.js';

const NETWORK = 'solana';
const OHLCV_TTL_MS = 5 * 60 * 1000;
const POOL_TTL_MS = 60 * 60 * 1000;
const SEARCH_TTL_MS = 5 * 60 * 1000;
const TRENDING_TTL_MS = 5 * 60 * 1000;
const TRENDING_KEY = 'trending';
const NEW_POOLS_TTL_MS = 60 * 1000;
const NEW_POOLS_KEY = 'new-pools';
export const MAX_MOVERS = 10;
const TOKEN_ID_PREFIX = `${NETWORK}_`;

export const CHART_RANGES = Object.freeze({
  day: { timeframe: 'hour', aggregate: 1, limit: 24 },
  week: { timeframe: 'hour', aggregate: 4, limit: 42 },
  month: { timeframe: 'day', aggregate: 1, limit: 30 },
});

function toPoints(list) {
  return list
    .map(([t, o, h, l, c]) => ({ t, o, h, l, c }))
    .filter((p) => [p.o, p.h, p.l, p.c].every((v) => Number.isFinite(v) && v > 0))
    .sort((a, b) => a.t - b.t);
}

export function createCoingeckoMarket({ config, fetchImpl = fetch, now = Date.now }) {
  const ohlcvCache = createTtlCache({ ttlMs: OHLCV_TTL_MS, now });
  const poolCache = createTtlCache({ ttlMs: POOL_TTL_MS, now });
  const searchCache = createTtlCache({ ttlMs: SEARCH_TTL_MS, now });
  const trendingCache = createTtlCache({ ttlMs: TRENDING_TTL_MS, now });
  const newPoolsCache = createTtlCache({ ttlMs: NEW_POOLS_TTL_MS, now });
  const headers = { [config.keyHeader]: config.apiKey, accept: 'application/json' };

  function get(path) {
    return fetchJson(fetchImpl, `${config.baseUrl}${path}`, {
      errorCode: 'provider_unavailable',
      headers,
    });
  }

  async function tokenPools(mint) {
    const cached = poolCache.get(mint);
    if (cached) return cached.value;
    const body = await get(`/onchain/networks/${NETWORK}/tokens/${mint}/pools?page=1`);
    const pools = Array.isArray(body?.data) ? body.data : [];
    poolCache.set(mint, pools);
    return pools;
  }

  async function tokenOhlcv(mint, { timeframe, aggregate, limit }) {
    const body = await get(
      `/onchain/networks/${NETWORK}/tokens/${mint}/ohlcv/${timeframe}?aggregate=${aggregate}&limit=${limit}&currency=usd`,
    );
    return body?.data?.attributes?.ohlcv_list ?? [];
  }

  async function poolOhlcv(mint, range, { timeframe, aggregate, limit }) {
    const pool = chooseChartPool(await tokenPools(mint), range, now());
    if (!pool) return [];
    const body = await get(
      `/onchain/networks/${NETWORK}/pools/${pool}/ohlcv/${timeframe}?aggregate=${aggregate}&limit=${limit}&currency=usd&token=${mint}`,
    );
    return body?.data?.attributes?.ohlcv_list ?? [];
  }

  async function loadChart(mint, range) {
    const spec = CHART_RANGES[range];
    if (config.tier === 'pro') {
      try {
        return { source: 'token', list: await tokenOhlcv(mint, spec) };
      } catch {
        return { source: 'pool', list: await poolOhlcv(mint, range, spec) };
      }
    }
    return { source: 'pool', list: await poolOhlcv(mint, range, spec) };
  }

  return {
    async getChart(mint, range) {
      const key = `${mint}:${range}`;
      const cached = ohlcvCache.get(key);
      if (cached) return cached.value;
      const { source, list } = await loadChart(mint, range);
      const points = toPoints(list);
      if (points.length < 2) throw new EarshotError('chart_unavailable');
      const chart = { mint, range, source, points };
      ohlcvCache.set(key, chart);
      return chart;
    },

    async trendingTokens() {
      const cached = trendingCache.get(TRENDING_KEY);
      if (cached) return cached.value;
      const body = await get(
        `/onchain/networks/${NETWORK}/trending_pools?include=base_token&page=1`,
      );
      const movers = collectMovers(body);
      trendingCache.set(TRENDING_KEY, movers);
      return movers;
    },

    async newPools() {
      const cached = newPoolsCache.get(NEW_POOLS_KEY);
      if (cached) return cached.value;
      const body = await get(
        `/onchain/networks/${NETWORK}/new_pools?include=base_token,quote_token&page=1`,
      );
      const pools = collectNewPools(body);
      newPoolsCache.set(NEW_POOLS_KEY, pools);
      return pools;
    },

    async searchTokens(query) {
      const key = query.toLowerCase();
      const cached = searchCache.get(key);
      if (cached) return cached.value;
      const body = await get(
        `/onchain/search/pools?query=${encodeURIComponent(query)}&network=${NETWORK}&include=base_token,quote_token`,
      );
      const tokens = collectTokens(body);
      searchCache.set(key, tokens);
      return tokens;
    },
  };
}

function percent(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function collectMovers(body) {
  const tokens = new Map(
    (body?.included ?? []).filter((i) => i.type === 'token').map((i) => [i.id, i.attributes]),
  );
  const seen = new Set();
  const movers = [];
  for (const pool of body?.data ?? []) {
    const token = tokens.get(pool.relationships?.base_token?.data?.id);
    if (!token || seen.has(token.address)) continue;
    seen.add(token.address);
    const change = pool.attributes?.price_change_percentage ?? {};
    movers.push({
      mint: token.address,
      symbol: token.symbol,
      name: token.name,
      imageUrl: safeImageUrl(token.image_url),
      priceUsd: percent(pool.attributes?.base_token_price_usd),
      change: { m5: percent(change.m5), h1: percent(change.h1), h24: percent(change.h24) },
      volume24hUsd: percent(pool.attributes?.volume_usd?.h24),
      poolCreatedAt: pool.attributes?.pool_created_at ?? null,
    });
    if (movers.length === MAX_MOVERS) break;
  }
  return movers;
}

function collectTokens(body) {
  const info = new Map(
    (body?.included ?? [])
      .filter((item) => item.type === 'token')
      .map((item) => [item.id, item.attributes]),
  );
  const liquidity = new Map();
  for (const pool of body?.data ?? []) {
    const reserve = Number(pool.attributes?.reserve_in_usd) || 0;
    for (const side of ['base_token', 'quote_token']) {
      const id = pool.relationships?.[side]?.data?.id;
      if (id) liquidity.set(id, (liquidity.get(id) ?? 0) + reserve);
    }
  }
  return [...info.entries()]
    .filter(([id]) => id.startsWith(TOKEN_ID_PREFIX))
    .map(([id, attrs]) => ({
      mint: attrs.address,
      symbol: attrs.symbol,
      name: attrs.name,
      imageUrl: safeImageUrl(attrs.image_url),
      listed: Boolean(attrs.coingecko_coin_id),
      liquidityUsd: liquidity.get(id) ?? 0,
    }));
}
