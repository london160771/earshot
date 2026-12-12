import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { RATE_LIMITS } from '../src/app.js';
import { clientAddress, edgeAddress } from '../src/middleware/clientAddress.js';
import { createTestApp } from './helpers/testApp.js';
import { createTestWallet } from './helpers/wallets.js';

const fakeRequest = (headers) => ({ headers, ip: '10.0.0.1' });
const CHALLENGE_LIMIT = RATE_LIMITS.challenge.limit;

async function challenges(app, count, headersFor) {
  const wallet = createTestWallet();
  const statuses = [];
  for (let i = 0; i < count; i += 1) {
    const res = await request(app)
      .post('/v1/auth/challenge')
      .set(headersFor(i))
      .send({ wallet: wallet.address });
    statuses.push(res.status);
  }
  return statuses;
}

describe('client address', () => {
  it('uses the edge address set by the hosting proxy', () => {
    const req = fakeRequest({ 'cf-connecting-ip': '203.0.113.5' });
    expect(edgeAddress(req)).toBe('203.0.113.5');
    expect(clientAddress(req)).toBe('203.0.113.5');
  });

  it('uses the browser address forwarded by the site proxy', () => {
    const req = fakeRequest({
      'cf-connecting-ip': '3.3.3.3',
      'x-vercel-forwarded-for': '198.51.100.7',
    });
    expect(edgeAddress(req)).toBe('3.3.3.3');
    expect(clientAddress(req)).toBe('198.51.100.7');
  });

  it('ignores values that are not addresses and falls back to the socket', () => {
    const req = fakeRequest({ 'cf-connecting-ip': 'nope', 'x-vercel-forwarded-for': 'x' });
    expect(edgeAddress(req)).toBe('10.0.0.1');
    expect(clientAddress(req)).toBe('10.0.0.1');
  });
});

describe('anonymous rate limits', () => {
  it('limits one browser behind the site proxy even when proxy addresses change', async () => {
    const { app } = createTestApp();
    const statuses = await challenges(app, CHALLENGE_LIMIT + 1, (i) => ({
      'cf-connecting-ip': `3.3.3.${i}`,
      'x-vercel-forwarded-for': '198.51.100.7',
    }));
    expect(statuses.at(-1)).toBe(429);
  });

  it('still limits a caller who fakes a new forwarded address each time', async () => {
    const { app } = createTestApp();
    const edgeLimit = CHALLENGE_LIMIT * RATE_LIMITS.edgeMultiplier;
    const statuses = await challenges(app, edgeLimit + 1, (i) => ({
      'cf-connecting-ip': '203.0.113.9',
      'x-vercel-forwarded-for': `198.51.${Math.floor(i / 250)}.${i % 250}`,
    }));
    expect(statuses.slice(0, edgeLimit).every((s) => s === 200)).toBe(true);
    expect(statuses.at(-1)).toBe(429);
  });

  it('keeps different browsers apart', async () => {
    const { app } = createTestApp();
    const first = await challenges(app, CHALLENGE_LIMIT, () => ({
      'x-vercel-forwarded-for': '198.51.100.1',
    }));
    const second = await challenges(app, 1, () => ({ 'x-vercel-forwarded-for': '198.51.100.2' }));
    expect([...first, ...second].every((s) => s === 200)).toBe(true);
  });
});
