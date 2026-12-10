import express from 'express';
import { healthRouter } from './routes/health.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { corsFor } from './middleware/cors.js';

export function createApp({ config, logger = console }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(corsFor(config.clientOrigin));
  app.use(express.json({ limit: '32kb' }));
  app.use(healthRouter(config));
  app.use(notFound);
  app.use(errorHandler(logger));
  return app;
}
