import { vi } from 'vitest';

const NOT_SIGNED_IN = {
  code: 'not_signed_in',
  message: 'You need to sign in with your wallet for this.',
  retryable: false,
  nextAction: 'Sign in with your wallet. Press K.',
};

function respond(status, body) {
  return Promise.resolve({ ok: status < 300, status, json: async () => body });
}

export function installFakeApi(routes = {}) {
  const calls = [];
  const fetchMock = vi.fn((url, init = {}) => {
    const path = new URL(url).pathname;
    const method = init.method ?? 'GET';
    calls.push({ path, method, body: init.body ? JSON.parse(init.body) : undefined, init });
    const handler = routes[`${method} ${path}`];
    if (handler) return respond(...handler(init));
    if (path === '/v1/me/profile') return respond(401, NOT_SIGNED_IN);
    return respond(404, {
      code: 'not_found',
      message: 'Not found.',
      retryable: false,
      nextAction: '',
    });
  });
  vi.stubGlobal('fetch', fetchMock);
  return { calls, fetchMock };
}
