import { Router } from 'express';
import { providerStatus } from '../config.js';

export function healthRouter(config) {
  const router = Router();
  router.get('/health', (req, res) => {
    res.json({ ok: true, providers: providerStatus(config) });
  });
  return router;
}
