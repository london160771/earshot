import request from 'supertest';
import { describe, expect, it } from 'vitest';
import express from 'express';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { createTestApp, signIn } from './helpers/testApp.js';
import { createTestWallet } from './helpers/wallets.js';

describe('storage outage for a signed-in user', () => {
  it('keeps public listening working and reports storage_unavailable on private routes', async () => {
    const { app, store } = createTestApp({
      walletService: { readWallet: async (address) => ({ address, holdings: [] }) },
    });
    const agent = request.agent(app);
    await signIn(agent, createTestWallet());
    store.sessions.find = async () => {
      throw new Error('db down');
    };
    const wallet = await agent.get('/v1/wallet/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263');
    expect(wallet.status).toBe(200);
    const profile = await agent.get('/v1/me/profile');
    expect(profile.status).toBe(503);
    expect(profile.body.code).toBe('storage_unavailable');
  });
});

describe('cross-site writes', () => {
  it('rejects a state-changing request from another origin', async () => {
    const { app } = createTestApp();
    const agent = request.agent(app);
    await signIn(agent, createTestWallet());
    const res = await agent.post('/v1/auth/signout').set('Origin', 'https://evil.example');
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('not_authorized');
    expect((await agent.get('/v1/me/profile')).status).toBe(200);
  });

  it('allows writes from the client origin', async () => {
    const { app } = createTestApp();
    const res = await request(app)
      .post('/v1/auth/challenge')
      .set('Origin', 'http://localhost:5173')
      .send({ wallet: createTestWallet().address });
    expect(res.status).toBe(200);
  });
});

describe('logs', () => {
  it('log the route family, never the wallet address in the path', async () => {
    const lines = [];
    const app = express();
    app.get('/v1/wallet/:address', () => {
      throw new Error('boom');
    });
    app.use(errorHandler({ error: (line) => lines.push(line) }));
    await request(app).get('/v1/wallet/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263');
    expect(lines).toEqual(['GET /v1/wallet failed: Error']);
  });
});
