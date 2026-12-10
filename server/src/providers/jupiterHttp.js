import { EarshotError } from '../errors.js';

const TIMEOUT_MS = 15000;
const TOO_MANY_REQUESTS = 429;
const UNAUTHORIZED = 401;

export function createJupiterHttp({ config, fetchImpl = fetch }) {
  return async function call(path, { timeoutMs = TIMEOUT_MS, token, body, ...init } = {}) {
    if (!config.apiKey) throw new EarshotError('provider_unavailable');
    const headers = { 'x-api-key': config.apiKey };
    if (token) headers.authorization = `Bearer ${token}`;
    if (body !== undefined) headers['content-type'] = 'application/json';
    let res;
    try {
      res = await fetchImpl(`${config.baseUrl}${path}`, {
        ...init,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch {
      throw new EarshotError('provider_unavailable');
    }
    const data = await res.json().catch(() => null);
    if (res.ok && data) return data;
    if (res.status === TOO_MANY_REQUESTS) throw new EarshotError('provider_busy');
    if (res.status === UNAUTHORIZED) throw new EarshotError('auth_failed');
    const error = new EarshotError('provider_unavailable');
    error.providerStatus = res.status;
    error.providerMessage = typeof data?.error === 'string' ? data.error : '';
    throw error;
  };
}
