import { Router } from 'express';
import { isSolanaAddress } from '../core/address.js';
import { EarshotError } from '../errors.js';

export function rwaRouter({ rwa }) {
  const router = Router();

  router.get('/v1/rwa', async (req, res) => {
    res.json(await rwa.list());
  });

  router.get('/v1/rwa/:mint', async (req, res) => {
    const { mint } = req.params;
    if (!isSolanaAddress(mint)) throw new EarshotError('unknown_token');
    res.json(await rwa.detail(mint));
  });

  return router;
}
