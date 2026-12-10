import { Router } from 'express';
import { computeStreak, isValidDay, lastBriefBefore } from '../core/streak.js';
import { EarshotError } from '../errors.js';
import { requireSession } from '../middleware/session.js';
import { fromStorage } from '../storage/guard.js';

export const STREAK_LOOKBACK_DAYS = 400;

function dayFrom(value, now) {
  if (!isValidDay(value, now())) {
    throw new EarshotError('command_not_understood', {
      message: 'That date is not today.',
      nextAction: 'Check your device clock.',
    });
  }
  return value;
}

export function briefRouter({ store, walletService, now }) {
  const router = Router();

  async function state(wallet, today) {
    const recent = await fromStorage(store.briefs.recent(wallet, STREAK_LOOKBACK_DAYS));
    return {
      date: today,
      streak: computeStreak(
        recent.map((b) => b.date),
        today,
      ),
      lastBrief: lastBriefBefore(recent, today),
    };
  }

  router.get('/v1/me/brief', requireSession, async (req, res) => {
    const today = dayFrom(req.query.date, now);
    res.set('Cache-Control', 'no-store');
    res.json(await state(req.session.wallet, today));
  });

  router.post('/v1/me/brief', requireSession, async (req, res) => {
    const { wallet } = req.session;
    const today = dayFrom(req.body?.date, now);
    const before = await state(wallet, today);
    const snapshot = await walletService.readWallet(wallet);
    const totalUsd = snapshot.pricing === 'ok' ? snapshot.totalUsd : null;
    await fromStorage(
      store.briefs.record({ wallet, date: today, totalUsd, playedAt: new Date(now()) }),
    );
    res.set('Cache-Control', 'no-store');
    res.json({ ...(await state(wallet, today)), lastBrief: before.lastBrief });
  });

  return router;
}
