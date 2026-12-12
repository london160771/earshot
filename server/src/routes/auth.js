import { Router } from 'express';
import { CHALLENGE_TTL_MS, buildChallengeMessage, createNonce } from '../auth/challenge.js';
import { verifyWalletSignature } from '../auth/signature.js';
import {
  SESSION_COOKIE,
  SESSION_TTL_MS,
  createSessionToken,
  hashSessionToken,
  sessionCookieOptions,
} from '../auth/session.js';
import { assertSolanaAddress } from '../core/address.js';
import { EarshotError } from '../errors.js';
import { fromStorage } from '../storage/guard.js';

export function authRouter({ store, config, secret, now, challengeLimiter }) {
  const router = Router();
  const cookieOptions = sessionCookieOptions(config.clientOrigin);

  router.post('/v1/auth/challenge', challengeLimiter, async (req, res) => {
    const wallet = assertSolanaAddress(req.body?.wallet);
    const nonce = createNonce();
    const issuedAt = new Date(now());
    const expiresAt = new Date(issuedAt.getTime() + CHALLENGE_TTL_MS);
    const message = buildChallengeMessage({
      origin: config.clientOrigin,
      wallet,
      nonce,
      issuedAt,
      expiresAt,
    });
    await fromStorage(store.challenges.create({ nonce, wallet, message, expiresAt }));
    res.json({ nonce, message, expiresAt: expiresAt.toISOString() });
  });

  router.post('/v1/auth/verify', async (req, res) => {
    const { wallet, signature, nonce } = req.body ?? {};
    assertSolanaAddress(wallet);
    if (typeof nonce !== 'string' || typeof signature !== 'string') {
      throw new EarshotError('challenge_expired');
    }
    const challenge = await fromStorage(store.challenges.consume(nonce, new Date(now())));
    if (!challenge) throw new EarshotError('challenge_expired');
    if (challenge.wallet !== wallet) throw new EarshotError('not_authorized');
    if (!verifyWalletSignature({ wallet, message: challenge.message, signature })) {
      throw new EarshotError('not_authorized');
    }
    const token = createSessionToken();
    const time = new Date(now());
    await fromStorage(
      store.sessions.create({
        tokenHash: hashSessionToken(token, secret),
        wallet,
        expiresAt: new Date(now() + SESSION_TTL_MS),
      }),
    );
    await fromStorage(store.users.touch(wallet, time));
    res.cookie(SESSION_COOKIE, token, cookieOptions);
    res.json({ wallet });
  });

  router.post('/v1/auth/signout', async (req, res) => {
    if (req.session) await fromStorage(store.sessions.remove(req.session.tokenHash));
    res.clearCookie(SESSION_COOKIE, {
      httpOnly: cookieOptions.httpOnly,
      secure: cookieOptions.secure,
      sameSite: cookieOptions.sameSite,
      path: cookieOptions.path,
    });
    res.json({ ok: true });
  });

  return router;
}
