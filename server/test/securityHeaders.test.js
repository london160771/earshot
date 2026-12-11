import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createTestApp } from './helpers/testApp.js';

describe('security headers', () => {
  it('marks every response nosniff with no referrer', async () => {
    const { app } = createTestApp();
    const res = await request(app).get('/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['referrer-policy']).toBe('no-referrer');
  });

  it('forbids caching of private and sign-in responses', async () => {
    const { app } = createTestApp();
    const profile = await request(app).get('/v1/me/profile');
    expect(profile.status).toBe(401);
    expect(profile.headers['cache-control']).toBe('no-store');
    const challenge = await request(app).post('/v1/auth/challenge').send({ wallet: 'bad' });
    expect(challenge.headers['cache-control']).toBe('no-store');
  });

  it('leaves public market responses cacheable by default', async () => {
    const { app } = createTestApp();
    const res = await request(app).get('/health');
    expect(res.headers['cache-control']).toBeUndefined();
  });
});
