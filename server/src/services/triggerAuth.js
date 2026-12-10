import { EarshotError } from '../errors.js';

const REFRESH_MARGIN_MS = 60 * 1000;
const NEEDS_LOGIN = Object.freeze({
  message: 'Jupiter needs a one-time login before limit orders.',
  nextAction: 'Sign the Jupiter login message in your wallet. It costs nothing.',
});

export function createTriggerAuth({ trigger, now = Date.now }) {
  const sessions = new Map();

  function remember(wallet, tokens) {
    const expiresAt = Date.parse(tokens.expiresAt);
    if (!tokens.accessToken || !tokens.refreshToken || Number.isNaN(expiresAt)) {
      throw new EarshotError('auth_failed');
    }
    sessions.set(wallet, {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresAt,
    });
  }

  async function tokenFor(wallet) {
    const entry = sessions.get(wallet);
    if (!entry) throw new EarshotError('auth_failed', NEEDS_LOGIN);
    if (entry.expiresAt - REFRESH_MARGIN_MS > now()) return entry.accessToken;
    try {
      remember(wallet, await trigger.refresh(entry.refreshToken));
    } catch {
      sessions.delete(wallet);
      throw new EarshotError('auth_failed', NEEDS_LOGIN);
    }
    return sessions.get(wallet).accessToken;
  }

  return {
    tokenFor,
    async withToken(wallet, task) {
      try {
        return await task(await tokenFor(wallet));
      } catch (err) {
        if (err.code === 'auth_failed') sessions.delete(wallet);
        throw err.code === 'auth_failed' ? new EarshotError('auth_failed', NEEDS_LOGIN) : err;
      }
    },
    async status(wallet) {
      try {
        await tokenFor(wallet);
        return { authenticated: true };
      } catch {
        const { challenge } = await trigger.challenge(wallet);
        if (typeof challenge !== 'string') throw new EarshotError('auth_failed');
        return { authenticated: false, challenge };
      }
    },
    async verify(wallet, signature) {
      if (typeof signature !== 'string' || signature.length === 0) {
        throw new EarshotError('auth_failed');
      }
      remember(wallet, await trigger.verify(wallet, signature));
      await trigger.ensureVault(sessions.get(wallet).accessToken);
      return { authenticated: true };
    },
  };
}
