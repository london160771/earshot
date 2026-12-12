import { Router } from 'express';
import { isSolanaAddress } from '../core/address.js';
import { matchSymbol, resolveCandidates } from '../core/tokenMatch.js';
import { EarshotError } from '../errors.js';
import { CHART_RANGES } from '../providers/coingeckoMarket.js';
import { rwaAssetByName } from '../rwaAssets.js';

const MAX_QUERY_LENGTH = 44;
const MAX_CANDIDATES = 5;
export const TRADE_PURPOSE = 'trade';

export function marketRouter({ market, coingecko }) {
  const router = Router();

  router.get('/v1/chart/:mint', async (req, res) => {
    const { mint } = req.params;
    if (!isSolanaAddress(mint)) throw new EarshotError('unknown_token');
    const range = req.query.range ?? 'week';
    if (!Object.hasOwn(CHART_RANGES, range)) {
      throw new EarshotError('chart_unavailable', {
        message: 'That time range is not available.',
        nextAction: 'Choose day, week or month.',
      });
    }
    res.json(await market.getChart(mint, range));
  });

  router.get('/v1/tokens/search', async (req, res) => {
    const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!query || query.length > MAX_QUERY_LENGTH) throw new EarshotError('unknown_token');

    if (isSolanaAddress(query)) {
      const meta = (await coingecko.getMetadata([query]))[query];
      if (!meta?.symbol) throw new EarshotError('unknown_token');
      const token = {
        mint: query,
        symbol: meta.symbol,
        name: meta.name,
        imageUrl: meta.imageUrl ?? null,
      };
      return res.json({ query, status: 'one', token, candidates: [token] });
    }

    const curated = rwaAssetByName(query);
    if (curated) {
      const token = {
        mint: curated.mint,
        symbol: curated.symbol,
        name: curated.name,
        imageUrl: null,
      };
      return res.json({ query, status: 'one', token, candidates: [token] });
    }

    const strict = req.query.purpose === TRADE_PURPOSE;
    const result = resolveCandidates(matchSymbol(await market.searchTokens(query), query), {
      strict,
    });
    if (result.status === 'none') throw new EarshotError('unknown_token');
    res.json({
      query,
      status: result.status,
      token: result.token ?? null,
      candidates: result.candidates.slice(0, MAX_CANDIDATES),
    });
  });

  return router;
}
