import express from 'express';
import { corsFor } from './middleware/cors.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { clientKey, rateLimit } from './middleware/rateLimit.js';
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
import { ordersRouter } from './routes/orders.js';
import { swapRouter } from './routes/swap.js';
import { watchlistRouter } from './routes/watchlist.js';
import { walletRouter } from './routes/wallet.js';

export const RATE_LIMITS = Object.freeze({
  api: { limit: 120, windowMs: 60 * 1000 },
  challenge: { limit: 10, windowMs: 60 * 1000 },
});

export function createApp({
  config,
  logger = console,
  store,
  market,
  coingecko,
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
  app.get('/diag-c11569d4f9f7ab6bcae205bf', (req, res) => {
    const pick = [
      'x-forwarded-for',
      'x-real-ip',
      'x-vercel-forwarded-for',
      'true-client-ip',
      'cf-connecting-ip',
      'x-vercel-id',
      'via',
      'forwarded',
    ];
    res.json({
      ip: req.ip,
      ips: req.ips,
      remote: req.socket.remoteAddress,
      headers: Object.fromEntries(pick.map((h) => [h, req.headers[h] ?? null])),
    });
  });
  app.use(corsFor(config.clientOrigin));
  app.use(rejectCrossSiteWrites(config.clientOrigin));
  app.use(express.json({ limit: '32kb' }));
  app.use(healthRouter(config));

  if (store && walletService) {
    const challengeLimiter = rateLimit({ ...RATE_LIMITS.challenge, keyOf: (req) => req.ip, now });
    app.use(attachSession({ store, secret, now }));
    app.use('/v1', rateLimit({ ...RATE_LIMITS.api, keyOf: clientKey, now }));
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
    if (swapService) {
      app.use(swapRouter({ swapService, demoWalletAddress: config.demoWalletAddress }));
    }
    if (orderService && triggerAuth) app.use(ordersRouter({ orderService, triggerAuth }));
  }

  app.use(notFound);
  app.use(errorHandler(logger));
  return app;
}
