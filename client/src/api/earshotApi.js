import { API_URL } from '../config.js';
import { toErrorEnvelope } from '../core/errorEnvelope.js';

export class ApiError extends Error {
  constructor(envelope) {
    super(envelope.message);
    this.envelope = envelope;
  }
}

async function request(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      credentials: 'include',
      headers: body ? { 'content-type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(toErrorEnvelope(null));
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(toErrorEnvelope(data));
  return data;
}

export const earshotApi = {
  getWallet: (address) => request(`/v1/wallet/${encodeURIComponent(address)}`),
  getChart: (mint, range) =>
    request(`/v1/chart/${encodeURIComponent(mint)}?range=${encodeURIComponent(range)}`),
  searchTokens: (query) => request(`/v1/tokens/search?q=${encodeURIComponent(query)}`),
  getChallenge: (wallet) => request('/v1/auth/challenge', { method: 'POST', body: { wallet } }),
  verify: (body) => request('/v1/auth/verify', { method: 'POST', body }),
  signOut: () => request('/v1/auth/signout', { method: 'POST' }),
  getProfile: () => request('/v1/me/profile'),
  putProfile: (settings) => request('/v1/me/profile', { method: 'PUT', body: settings }),
};
