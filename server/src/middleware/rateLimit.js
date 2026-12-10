import { EarshotError } from '../errors.js';

export function rateLimit({ limit, windowMs, keyOf, now }) {
  const windows = new Map();
  return (req, res, next) => {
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

export function clientKey(req) {
  return req.session ? `wallet:${req.session.wallet}` : `ip:${req.ip}`;
}
