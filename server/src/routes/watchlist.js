import { Router } from 'express';
import { isSolanaAddress } from '../core/address.js';
import { MAX_WATCHLIST, assignSoundId } from '../core/soundIdentity.js';
import { EarshotError } from '../errors.js';
import { requireSession } from '../middleware/session.js';
import { fromStorage } from '../storage/guard.js';

function mintFrom(value) {
  if (!isSolanaAddress(value)) throw new EarshotError('unknown_token');
  return value;
}

export function watchlistRouter({ store, coingecko, now }) {
  const router = Router();

  const list = async (wallet) => ({ items: await fromStorage(store.watchlists.list(wallet)) });

  router.get('/v1/me/watchlist', requireSession, async (req, res) => {
    res.json(await list(req.session.wallet));
  });

  router.post('/v1/me/watchlist', requireSession, async (req, res) => {
    const { wallet } = req.session;
    const mint = mintFrom(req.body?.mint);
    const current = await fromStorage(store.watchlists.list(wallet));
    if (current.some((item) => item.mint === mint)) return res.json({ items: current });
    if (current.length >= MAX_WATCHLIST) {
      throw new EarshotError('command_not_understood', {
        message: `You can watch up to ${MAX_WATCHLIST} tokens.`,
        nextAction: 'Stop watching one first.',
      });
    }
    const meta = (await coingecko.getMetadata([mint]).catch(() => ({})))[mint] ?? null;
    await fromStorage(
      store.watchlists.add({
        wallet,
        mint,
        symbol: meta?.symbol ?? null,
        name: meta?.name ?? null,
        imageUrl: meta?.imageUrl ?? null,
        soundId: assignSoundId(current.map((item) => item.soundId)),
        addedAt: new Date(now()),
      }),
    );
    res.json(await list(wallet));
  });

  router.delete('/v1/me/watchlist', requireSession, async (req, res) => {
    const { wallet } = req.session;
    await fromStorage(store.watchlists.remove(wallet, mintFrom(req.query.mint)));
    res.json(await list(wallet));
  });

  return router;
}
