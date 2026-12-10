import { Router } from 'express';
import { isSolanaAddress } from '../core/address.js';
import { EarshotError } from '../errors.js';

export const MAX_PRICE_MINTS = 30;

export function pricesRouter({ coingecko, market }) {
  const router = Router();

  router.get('/v1/prices', async (req, res) => {
    const mints = [
      ...new Set(
        String(req.query.mints ?? '')
          .split(',')
          .filter(Boolean),
      ),
    ];
    if (mints.length === 0 || mints.length > MAX_PRICE_MINTS || !mints.every(isSolanaAddress)) {
      throw new EarshotError('unknown_token', {
        message: `Send between 1 and ${MAX_PRICE_MINTS} token addresses.`,
      });
    }
    const prices = await coingecko.getPrices(mints);
    res.json({
      asOf: new Date().toISOString(),
      prices: Object.fromEntries(
        mints.map((mint) => [
          mint,
          {
            priceUsd: prices[mint]?.priceUsd ?? null,
            change24hPct: prices[mint]?.change24hPct ?? null,
          },
        ]),
      ),
    });
  });

  router.get('/v1/market/new-pools', async (req, res) => {
    res.json({ pools: await market.newPools() });
  });

  router.get('/v1/market/movers', async (req, res) => {
    res.json({ movers: await market.trendingTokens() });
  });

  return router;
}
