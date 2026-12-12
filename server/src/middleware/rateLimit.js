import { EarshotError } from '../errors.js';
import { clientAddress, edgeAddress } from './clientAddress.js';

export function rateLimit({ limit, windowMs, keyOf, now, skip = () => false }) {
  const windows = new Map();
  return (req, res, next) => {
    if (skip(req)) return next();
    const key = keyOf(req);
    const time = now();
    const current = windows.get(key);
    if (!current || time - current.start >= windowMs) {
      if (windows.size > limit * 1000) windows.clear();
      windows.set(key, { start: time, count: 1 });
      return next();
    }
    current.count += 1;
    if (current.count > limit) throw new EarshotError('rate_limited');
    next();
  };
}

export function anonymousLimiter({ limit, windowMs, edgeMultiplier, now }) {
  const perEdge = rateLimit({
    limit: limit * edgeMultiplier,
    windowMs,
    now,
    keyOf: edgeAddress,
  });
  const perClient = rateLimit({ limit, windowMs, now, keyOf: clientAddress });
  return (req, res, next) => perEdge(req, res, () => perClient(req, res, next));
}

export function clientKey(req) {
  return req.session ? `wallet:${req.session.wallet}` : `ip:${clientAddress(req)}`;
}
