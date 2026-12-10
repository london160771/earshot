import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { CHALLENGE_TTL_MS } from '../src/auth/challenge.js';
import { createUnavailableStore } from '../src/storage/unavailableStore.js';
import { createTestApp, signIn } from './helpers/testApp.js';
import { createTestWallet } from './helpers/wallets.js';

describe('Sign in with Solana', () => {
  it('issues a one-time challenge that names the wallet and says it costs nothing', async () => {
    const { app } = createTestApp();
    const wallet = createTestWallet();
    const res = await request(app).post('/v1/auth/challenge').send({ wallet: wallet.address });
    expect(res.status).toBe(200);
    expect(res.body.message).toContain(wallet.address);
    expect(res.body.message).toContain('not a transaction and costs nothing');
    expect(res.body.message).toContain(res.body.nonce);
  });

  it('rejects a challenge for an invalid address', async () => {
    const { app } = createTestApp();
    const res = await request(app).post('/v1/auth/challenge').send({ wallet: 'not-a-wallet' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('invalid_address');
  });

  it('signs in with a valid signature and sets an HTTP-only session cookie', async () => {
    const { app } = createTestApp();
    const wallet = createTestWallet();
    const agent = request.agent(app);
    const res = await signIn(agent, wallet);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ wallet: wallet.address });
    expect(res.headers['set-cookie'][0]).toMatch(/earshot_session=.+HttpOnly/);
    const profile = await agent.get('/v1/me/profile');
    expect(profile.body.wallet).toBe(wallet.address);
  });

  it('rejects a replayed challenge with challenge_expired', async () => {
    const { app } = createTestApp();
    const wallet = createTestWallet();
    const challenge = await request(app)
      .post('/v1/auth/challenge')
      .send({ wallet: wallet.address });
    const body = {
      wallet: wallet.address,
      nonce: challenge.body.nonce,
      signature: wallet.signMessage(challenge.body.message),
    };
    expect((await request(app).post('/v1/auth/verify').send(body)).status).toBe(200);
    const replay = await request(app).post('/v1/auth/verify').send(body);
    expect(replay.status).toBe(401);
    expect(replay.body.code).toBe('challenge_expired');
  });

  it('rejects an expired challenge with challenge_expired', async () => {
    const { app, clock } = createTestApp();
    const wallet = createTestWallet();
    const challenge = await request(app)
      .post('/v1/auth/challenge')
      .send({ wallet: wallet.address });
    clock.now += CHALLENGE_TTL_MS + 1;
    const res = await request(app)
      .post('/v1/auth/verify')
      .send({
        wallet: wallet.address,
        nonce: challenge.body.nonce,
        signature: wallet.signMessage(challenge.body.message),
      });
    expect(res.body.code).toBe('challenge_expired');
  });

  it('rejects a signature from a different wallet (wrong signer)', async () => {
    const { app } = createTestApp();
    const victim = createTestWallet();
    const attacker = createTestWallet();
    const challenge = await request(app)
      .post('/v1/auth/challenge')
      .send({ wallet: victim.address });
    const res = await request(app)
      .post('/v1/auth/verify')
      .send({
        wallet: victim.address,
        nonce: challenge.body.nonce,
        signature: attacker.signMessage(challenge.body.message),
      });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('not_authorized');
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('rejects a challenge used for a different wallet', async () => {
    const { app } = createTestApp();
    const a = createTestWallet();
    const b = createTestWallet();
    const challenge = await request(app).post('/v1/auth/challenge').send({ wallet: a.address });
    const res = await request(app)
      .post('/v1/auth/verify')
      .send({
        wallet: b.address,
        nonce: challenge.body.nonce,
        signature: b.signMessage(challenge.body.message),
      });
    expect(res.body.code).toBe('not_authorized');
  });

  it('rejects a tampered message signature', async () => {
    const { app } = createTestApp();
    const wallet = createTestWallet();
    const challenge = await request(app)
      .post('/v1/auth/challenge')
      .send({ wallet: wallet.address });
    const res = await request(app)
      .post('/v1/auth/verify')
      .send({
        wallet: wallet.address,
        nonce: challenge.body.nonce,
        signature: wallet.signMessage('something else'),
      });
    expect(res.body.code).toBe('not_authorized');
  });

  it('signs out and the session stops working', async () => {
    const { app } = createTestApp();
    const agent = request.agent(app);
    await signIn(agent, createTestWallet());
    expect((await agent.post('/v1/auth/signout')).body).toEqual({ ok: true });
    const res = await agent.get('/v1/me/profile');
    expect(res.body.code).toBe('not_signed_in');
  });

  it('expires sessions after their lifetime', async () => {
    const { app, clock } = createTestApp();
    const agent = request.agent(app);
    await signIn(agent, createTestWallet());
    clock.now += 8 * 24 * 60 * 60 * 1000;
    expect((await agent.get('/v1/me/profile')).body.code).toBe('not_signed_in');
  });

  it('reports storage_unavailable when the database is down', async () => {
    const { app } = createTestApp({ store: createUnavailableStore() });
    const res = await request(app)
      .post('/v1/auth/challenge')
      .send({ wallet: createTestWallet().address });
    expect(res.status).toBe(503);
    expect(res.body.code).toBe('storage_unavailable');
  });

  it('rate limits challenge requests', async () => {
    const { app } = createTestApp();
    const wallet = createTestWallet();
    let last;
    for (let i = 0; i < 11; i += 1) {
      last = await request(app).post('/v1/auth/challenge').send({ wallet: wallet.address });
    }
    expect(last.status).toBe(429);
    expect(last.body.code).toBe('rate_limited');
  });
});
