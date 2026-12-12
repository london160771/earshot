import express from 'express';
import { corsFor } from './middleware/cors.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { anonymousLimiter, clientKey, rateLimit } from './middleware/rateLimit.js';
import { edgeAddress } from './middleware/clientAddress.js';
import { rejectCrossSiteWrites } from './middleware/sameOrigin.js';
import { attachSession } from './middleware/session.js';
import { securityHeaders } from './middleware/securityHeaders.js';
import { authRouter } from './routes/auth.js';
import { briefRouter } from './routes/brief.js';
import { historyRouter } from './routes/history.js';
import { healthRouter } from './routes/health.js';
import { marketRouter } from './routes/market.js';
import { meRouter } from './routes/me.js';
import { pricesRouter } from './routes/prices.js';
import { rwaRouter } from './routes/rwa.js';
import { ordersRouter } from './routes/orders.js';
import { swapRouter } from './routes/swap.js';
import { watchlistRouter } from './routes/watchlist.js';
import { walletRouter } from './routes/wallet.js';

export const RATE_LIMITS = Object.freeze({
  api: { limit: 120, windowMs: 60 * 1000 },
  challenge: { limit: 10, windowMs: 60 * 1000 },
  edgeMultiplier: 10,
});

export function createApp({
  config,
  logger = console,
  store,
  market,
  coingecko,
  rwa,
  walletService,
  swapService,
  orderService,
  triggerAuth,
  secret,
  now = Date.now,
}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxyHops);
  app.use(securityHeaders);
  app.use(corsFor(config.clientOrigin));
  app.use(rejectCrossSiteWrites(config.clientOrigin));
  app.use(express.json({ limit: '32kb' }));
  app.use(healthRouter(config));

  if (store && walletService) {
    const challengeLimiter = anonymousLimiter({
      ...RATE_LIMITS.challenge,
      edgeMultiplier: RATE_LIMITS.edgeMultiplier,
      now,
    });
    app.use(attachSession({ store, secret, now }));
    app.use('/v1', rateLimit({ ...RATE_LIMITS.api, keyOf: clientKey, now }));
    app.use(
      '/v1',
      rateLimit({
        limit: RATE_LIMITS.api.limit * RATE_LIMITS.edgeMultiplier,
        windowMs: RATE_LIMITS.api.windowMs,
        keyOf: edgeAddress,
        skip: (req) => Boolean(req.session),
        now,
      }),
    );
    app.use(authRouter({ store, config, secret, now, challengeLimiter }));
    app.use(meRouter({ store, now }));
    app.use(walletRouter({ walletService, demoWalletAddress: config.demoWalletAddress }));
    app.use(briefRouter({ store, walletService, now }));
    app.use(historyRouter({ store }));
    if (market && coingecko) {
      app.use(marketRouter({ market, coingecko }));
      app.use(pricesRouter({ market, coingecko }));
      app.use(watchlistRouter({ store, coingecko, now }));
    }
    if (rwa) app.use(rwaRouter({ rwa }));
    if (swapService) {
      app.use(swapRouter({ swapService, demoWalletAddress: config.demoWalletAddress }));
    }
    if (orderService && triggerAuth) app.use(ordersRouter({ orderService, triggerAuth }));
  }

  app.use(notFound);
  app.use(errorHandler(logger));
  return app;
}
