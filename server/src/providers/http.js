import { EarshotError } from '../errors.js';

const DEFAULT_TIMEOUT_MS = 10000;

export async function fetchJson(
  fetchImpl,
  url,
  { errorCode, timeoutMs = DEFAULT_TIMEOUT_MS, ...init } = {},
) {
  let res;
  try {
    res = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  } catch {
    throw new EarshotError(errorCode);
  }
  if (!res.ok) throw new EarshotError(errorCode);
  try {
    return await res.json();
  } catch {
    throw new EarshotError(errorCode);
  }
}
