import { createRequestGate } from '../core/requestGate.js';
import { createJupiterHttp } from './jupiterHttp.js';

const EXECUTE_TIMEOUT_MS = 60000;
export const JUPITER_MIN_INTERVAL_MS = 1000;
export const JUPITER_MAX_WAIT_MS = 4000;

export function createJupiterGate({ now = Date.now, sleep } = {}) {
  return createRequestGate({
    minIntervalMs: JUPITER_MIN_INTERVAL_MS,
    maxWaitMs: JUPITER_MAX_WAIT_MS,
    now,
    sleep,
  });
}

export function createJupiterProvider({ config, fetchImpl, gate = createJupiterGate() }) {
  const call = createJupiterHttp({ config, fetchImpl });
  return {
    order({ inputMint, outputMint, amount, taker }) {
      const params = new URLSearchParams({ inputMint, outputMint, amount });
      if (taker) params.set('taker', taker);
      return gate(() => call(`/swap/v2/order?${params}`));
    },
    execute({ signedTransaction, requestId }) {
      return call('/swap/v2/execute', {
        method: 'POST',
        timeoutMs: EXECUTE_TIMEOUT_MS,
        body: { signedTransaction, requestId },
      });
    },
  };
}
