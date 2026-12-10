import { createRequestGate } from '../core/requestGate.js';
import { EarshotError } from '../errors.js';

const TIMEOUT_MS = 15000;
const EXECUTE_TIMEOUT_MS = 60000;
const TOO_MANY_REQUESTS = 429;
export const JUPITER_MIN_INTERVAL_MS = 1000;
export const JUPITER_MAX_WAIT_MS = 4000;

export function createJupiterProvider({ config, fetchImpl = fetch, now = Date.now, sleep }) {
  const gate = createRequestGate({
    minIntervalMs: JUPITER_MIN_INTERVAL_MS,
    maxWaitMs: JUPITER_MAX_WAIT_MS,
    now,
    sleep,
  });

  async function call(path, { timeoutMs = TIMEOUT_MS, ...init } = {}) {
    if (!config.apiKey) throw new EarshotError('provider_unavailable');
    let res;
    try {
      res = await fetchImpl(`${config.baseUrl}${path}`, {
        ...init,
        headers: { 'x-api-key': config.apiKey, ...init.headers },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch {
      throw new EarshotError('provider_unavailable');
    }
    if (res.status === TOO_MANY_REQUESTS) throw new EarshotError('provider_busy');
    const body = await res.json().catch(() => null);
    if (!res.ok || !body) throw new EarshotError('provider_unavailable');
    return body;
  }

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
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ signedTransaction, requestId }),
      });
    },
  };
}
