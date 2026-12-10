import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { EarshotError } from '../src/errors.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

const SECRETS = {
  COINGECKO_API_KEY: 'cg-secret-value',
  COINGECKO_API_TIER: 'pro',
  SOLANA_RPC_URL: 'https://rpc.example/?api-key=rpc-secret-value',
  JUPITER_API_KEY: 'jup-secret-value',
  MONGODB_URI: 'mongodb+srv://user:mongo-secret-value@host/db',
  SESSION_SECRET: 'session-secret-value',
  CLIENT_ORIGIN: 'https://earshot.example',
};
const silentLogger = { error: () => {} };

describe('proxy trust', () => {
  it('trusts one proxy hop by default and the configured number behind a rewrite', () => {
    const silent = { error: () => {} };
    expect(createApp({ config: loadConfig({}), logger: silent }).get('trust proxy')).toBe(1);
    const proxied = createApp({ config: loadConfig({ TRUST_PROXY_HOPS: '2' }), logger: silent });
    expect(proxied.get('trust proxy')).toBe(2);
    expect(loadConfig({ TRUST_PROXY_HOPS: 'lots' }).trustProxyHops).toBe(1);
  });
});

describe('GET /health', () => {
  it('reports ok and which providers are configured', async () => {
    const app = createApp({ config: loadConfig(SECRETS), logger: silentLogger });
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      ok: true,
      providers: {
        coingecko: { configured: true, tier: 'pro' },
        solana: { configured: true },
        jupiter: { configured: true },
        mongodb: { configured: true },
      },
    });
  });

  it('never returns a secret (INV-5)', async () => {
    const app = createApp({ config: loadConfig(SECRETS), logger: silentLogger });
    const res = await request(app).get('/health');
    for (const secret of [
      'cg-secret-value',
      'rpc-secret-value',
      'jup-secret-value',
      'mongo-secret-value',
      'session-secret-value',
    ]) {
      expect(res.text).not.toContain(secret);
    }
  });

  it('reports missing keys as not configured', async () => {
    const app = createApp({ config: loadConfig({}), logger: silentLogger });
    const res = await request(app).get('/health');
    expect(res.body.providers.coingecko).toEqual({ configured: false, tier: 'demo' });
    expect(res.body.providers.jupiter.configured).toBe(false);
  });

  it('allows CORS only for the client origin', async () => {
    const app = createApp({ config: loadConfig(SECRETS), logger: silentLogger });
    const allowed = await request(app).get('/health').set('Origin', 'https://earshot.example');
    expect(allowed.headers['access-control-allow-origin']).toBe('https://earshot.example');
    const blocked = await request(app).get('/health').set('Origin', 'https://evil.example');
    expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('error handler', () => {
  function appThatThrows(error) {
    const app = express();
    app.get('/boom', async () => {
      throw error;
    });
    app.use(errorHandler(silentLogger));
    return app;
  }

  it('turns an EarshotError into its envelope and status', async () => {
    const res = await request(appThatThrows(new EarshotError('rate_limited'))).get('/boom');
    expect(res.status).toBe(429);
    expect(res.body).toEqual({
      code: 'rate_limited',
      message: 'Too many requests.',
      retryable: true,
      nextAction: 'Wait a few seconds.',
    });
  });

  it('fails closed on unknown errors without leaking details', async () => {
    const res = await request(appThatThrows(new Error('db password is hunter2'))).get('/boom');
    expect(res.status).toBe(503);
    expect(res.body.code).toBe('provider_unavailable');
    expect(res.text).not.toContain('hunter2');
  });

  it('returns a structured 404 for unknown routes', async () => {
    const app = createApp({ config: loadConfig({}), logger: silentLogger });
    const res = await request(app).get('/nope');
    expect(res.status).toBe(404);
    expect(Object.keys(res.body)).toEqual(['code', 'message', 'retryable', 'nextAction']);
  });
});
