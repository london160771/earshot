import { Router } from 'express';
import { EarshotError } from '../errors.js';
import { requireSession } from '../middleware/session.js';
import { fromStorage } from '../storage/guard.js';

export const HISTORY_MAX_SPAN_MS = 31 * 24 * 60 * 60 * 1000;
export const HISTORY_LIMIT = 50;

function badRange() {
  return new EarshotError('command_not_understood', {
    message: 'That time range is not valid.',
    nextAction: 'Ask about today or yesterday.',
  });
}

function timeFrom(value) {
  const time = typeof value === 'string' ? Date.parse(value) : NaN;
  if (!Number.isFinite(time)) throw badRange();
  return new Date(time);
}

export function historyRouter({ store }) {
  const router = Router();

  router.get('/v1/me/swaps', requireSession, async (req, res) => {
    const from = timeFrom(req.query.from);
    const to = timeFrom(req.query.to);
    const span = to - from;
    if (span <= 0 || span > HISTORY_MAX_SPAN_MS) throw badRange();
    const swaps = await fromStorage(
      store.swaps.between(req.session.wallet, from, to, HISTORY_LIMIT),
    );
    res.set('Cache-Control', 'no-store');
    res.json({
      swaps: swaps.map((s) => ({ ...s, at: new Date(s.at).toISOString() })),
    });
  });

  return router;
}
