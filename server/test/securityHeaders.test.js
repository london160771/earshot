import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { sessionCookieOptions } from '../src/auth/session.js';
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

  it('keeps the session cookie same-site and secure on https', () => {
    expect(sessionCookieOptions('https://earshot.example')).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
    });
    expect(sessionCookieOptions('http://localhost:5173')).toMatchObject({
      secure: false,
      sameSite: 'lax',
    });
  });

  it('answers a broken request body as a client error, not a provider outage', async () => {
    const { app } = createTestApp();
    const res = await request(app)
      .post('/v1/auth/challenge')
      .set('Content-Type', 'application/json')
      .send('{"wallet":');
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ code: 'command_not_understood', retryable: false });
  });

  it('leaves public market responses cacheable by default', async () => {
    const { app } = createTestApp();
    const res = await request(app).get('/health');
    expect(res.headers['cache-control']).toBeUndefined();
  });
});
