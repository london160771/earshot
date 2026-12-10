import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createTestApp, signIn } from './helpers/testApp.js';
import { createTestWallet } from './helpers/wallets.js';

const SECRET_WORDS =
  'abandon ability able about above absent absorb abstract absurd abuse access accident';
const SECRET_FIELDS = {
  privateKey: SECRET_WORDS,
  seedPhrase: SECRET_WORDS,
  mnemonic: SECRET_WORDS,
};

describe('INV-8 no custody', () => {
  it('never stores key material sent alongside any private write', async () => {
    const { app, store } = createTestApp();
    const agent = request.agent(app);
    const wallet = createTestWallet();
    const challenge = await agent
      .post('/v1/auth/challenge')
      .send({ wallet: wallet.address, ...SECRET_FIELDS });
    await agent.post('/v1/auth/verify').send({
      wallet: wallet.address,
      nonce: challenge.body.nonce,
      signature: wallet.signMessage(challenge.body.message),
      ...SECRET_FIELDS,
    });
    const profile = await agent
      .put('/v1/me/profile')
      .send({ speechMode: 'voice', ...SECRET_FIELDS });
    expect(profile.status).toBe(200);
    await agent.post('/v1/me/brief').send({ date: '2027-01-15', ...SECRET_FIELDS });
    expect(store.data.profiles.size).toBe(1);
    const stored = JSON.stringify(
      Object.fromEntries(
        Object.entries(store.data).map(([name, value]) => [
          name,
          value instanceof Map ? [...value.values()] : value,
        ]),
      ),
    );
    expect(stored).not.toContain('abandon');
    expect(stored).not.toMatch(/privateKey|seedPhrase|mnemonic/);
  });

  it('signs in with a signature only, never a key', async () => {
    const { app } = createTestApp();
    const agent = request.agent(app);
    const response = await signIn(agent, createTestWallet());
    expect(response.status).toBe(200);
    expect(JSON.stringify(response.body)).not.toMatch(/privateKey|seed|mnemonic/i);
  });
});
