import { Router } from 'express';
import { publicProfile, validateProfileUpdate } from '../core/profile.js';
import { requireSession } from '../middleware/session.js';
import { fromStorage } from '../storage/guard.js';

export function meRouter({ store, now }) {
  const router = Router();

  router.get('/v1/me/profile', requireSession, async (req, res) => {
    const { wallet } = req.session;
    res.json(publicProfile(wallet, await fromStorage(store.profiles.get(wallet))));
  });

  router.put('/v1/me/profile', requireSession, async (req, res) => {
    const { wallet } = req.session;
    const update = validateProfileUpdate(req.body);
    const saved = await fromStorage(store.profiles.put(wallet, update, new Date(now())));
    res.json(publicProfile(wallet, saved));
  });

  return router;
}
