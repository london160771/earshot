import { SESSION_COOKIE, hashSessionToken, readCookie } from '../auth/session.js';
import { EarshotError } from '../errors.js';

export function attachSession({ store, secret, now }) {
  return async (req, res, next) => {
    req.session = null;
    req.sessionStorageDown = false;
    const token = readCookie(req.headers.cookie, SESSION_COOKIE);
    if (!token) return next();
    try {
      const record = await store.sessions.find(hashSessionToken(token, secret), new Date(now()));
      if (record)
        req.session = { wallet: record.wallet, tokenHash: hashSessionToken(token, secret) };
    } catch {
      req.sessionStorageDown = true;
    }
    next();
  };
}

export function requireSession(req, res, next) {
  if (req.sessionStorageDown) throw new EarshotError('storage_unavailable');
  if (!req.session) throw new EarshotError('not_signed_in');
  next();
}
