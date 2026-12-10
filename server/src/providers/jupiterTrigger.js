import { EarshotError } from '../errors.js';
import { createJupiterGate } from './jupiter.js';
import { createJupiterHttp } from './jupiterHttp.js';

const BASE = '/trigger/v2';
const NOT_FOUND = 404;
const FORBIDDEN = 403;
const BAD_REQUEST = 400;
const VAULT_RETRY_MS = 1500;
const MINIMUM_PATTERN = /at least ([\d.]+) USD \(current value: ([\d.]+) USD\)/;

function minimumError(err) {
  const match = MINIMUM_PATTERN.exec(err.providerMessage ?? '');
  if (err.providerStatus !== BAD_REQUEST || !match) return err;
  return new EarshotError('order_below_minimum', {
    message: `That order is worth about $${match[2]}. Jupiter's minimum is $${match[1]}.`,
  });
}

export function createJupiterTrigger({ config, fetchImpl, gate = createJupiterGate(), sleep }) {
  const call = createJupiterHttp({ config, fetchImpl });
  const wait = sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  const send = (path, options) => gate(() => call(`${BASE}${path}`, options));

  async function craftOnce(token, body) {
    try {
      return await send('/deposit/craft', { method: 'POST', token, body });
    } catch (err) {
      throw minimumError(err);
    }
  }

  return {
    challenge(walletPubkey) {
      return send('/auth/challenge', { method: 'POST', body: { walletPubkey, type: 'message' } });
    },
    verify(walletPubkey, signature) {
      return send('/auth/verify', {
        method: 'POST',
        body: { type: 'message', walletPubkey, signature, authMode: 'access_refresh' },
      });
    },
    refresh(refreshToken) {
      return send('/auth/refresh', { method: 'POST', body: { refreshToken } });
    },
    async ensureVault(token) {
      try {
        return await send('/vault', { token });
      } catch (err) {
        if (err.providerStatus !== NOT_FOUND) throw err;
        return send('/vault/register', { token });
      }
    },
    async craftDeposit(token, body) {
      try {
        return await craftOnce(token, body);
      } catch (err) {
        if (err.providerStatus !== FORBIDDEN) throw err;
        await wait(VAULT_RETRY_MS);
        return craftOnce(token, body);
      }
    },
    createOrder(token, body) {
      return send('/orders/price', { method: 'POST', token, body });
    },
    history(token) {
      return send('/orders/history?limit=50', { token });
    },
    cancel(token, id) {
      return send(`/orders/price/cancel/${encodeURIComponent(id)}`, { method: 'POST', token });
    },
    confirmCancel(token, id, body) {
      return send(`/orders/price/confirm-cancel/${encodeURIComponent(id)}`, {
        method: 'POST',
        token,
        body,
      });
    },
  };
}
