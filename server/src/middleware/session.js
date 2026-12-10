import { SESSION_COOKIE, hashSessionToken, readCookie } from '../auth/session.js';
import { EarshotError } from '../errors.js';
import { fromStorage } from '../storage/guard.js';

export function attachSession({ store, secret, now }) {
  return async (req, res, next) => {
    req.session = null;
    const token = readCookie(req.headers.cookie, SESSION_COOKIE);
    if (!token) return next();
    const tokenHash = hashSessionToken(token, secret);
    const record = await fromStorage(store.sessions.find(tokenHash, new Date(now())));
    if (record) req.session = { wallet: record.wallet, tokenHash };
    next();
  };
}

export function requireSession(req, res, next) {
  if (!req.session) throw new EarshotError('not_signed_in');
  next();
}
