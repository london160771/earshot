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
  searchTokens: (query, { purpose } = {}) =>
    request(
      `/v1/tokens/search?q=${encodeURIComponent(query)}${purpose ? `&purpose=${purpose}` : ''}`,
    ),
  swapQuote: (body) => request('/v1/swap/quote', { method: 'POST', body }),
  swapExecute: (body) => request('/v1/swap/execute', { method: 'POST', body }),
  getBrief: (date) => request(`/v1/me/brief?date=${encodeURIComponent(date)}`),
  getSwaps: ({ from, to }) =>
    request(`/v1/me/swaps?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`),
  recordBrief: (date) => request('/v1/me/brief', { method: 'POST', body: { date } }),
  ordersAuth: (body) => request('/v1/me/orders/auth', { method: 'POST', body }),
  getOrders: () => request('/v1/me/orders'),
  draftOrder: (body) => request('/v1/me/orders', { method: 'POST', body }),
  createOrder: (body) => request('/v1/me/orders', { method: 'POST', body }),
  startCancelOrder: (id) =>
    request(`/v1/me/orders?id=${encodeURIComponent(id)}`, { method: 'DELETE' }),
  confirmCancelOrder: (id, body) =>
    request(`/v1/me/orders?id=${encodeURIComponent(id)}`, { method: 'DELETE', body }),
  getPrices: (mints) => request(`/v1/prices?mints=${mints.map(encodeURIComponent).join(',')}`),
  getMovers: () => request('/v1/market/movers'),
  getNewPools: () => request('/v1/market/new-pools'),
  getRwa: () => request('/v1/rwa'),
  getRwaAsset: (mint) => request(`/v1/rwa/${encodeURIComponent(mint)}`),
  getWatchlist: () => request('/v1/me/watchlist'),
  addWatch: (mint) => request('/v1/me/watchlist', { method: 'POST', body: { mint } }),
  removeWatch: (mint) =>
    request(`/v1/me/watchlist?mint=${encodeURIComponent(mint)}`, { method: 'DELETE' }),
  getChallenge: (wallet) => request('/v1/auth/challenge', { method: 'POST', body: { wallet } }),
  verify: (body) => request('/v1/auth/verify', { method: 'POST', body }),
  signOut: () => request('/v1/auth/signout', { method: 'POST' }),
  getProfile: () => request('/v1/me/profile'),
  putProfile: (settings) => request('/v1/me/profile', { method: 'PUT', body: settings }),
};
