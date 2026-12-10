import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createTestApp, signIn } from './helpers/testApp.js';
import { createTestWallet } from './helpers/wallets.js';

async function twoUsers() {
  const { app, store } = createTestApp();
  const alice = createTestWallet();
  const bob = createTestWallet();
  const aliceAgent = request.agent(app);
  const bobAgent = request.agent(app);
  await signIn(aliceAgent, alice);
  await signIn(bobAgent, bob);
  return { app, store, alice, bob, aliceAgent, bobAgent };
}

describe('/v1/me/profile', () => {
  it('needs a session', async () => {
    const { app } = createTestApp();
    const get = await request(app).get('/v1/me/profile');
    const put = await request(app).put('/v1/me/profile').send({ speechMode: 'voice' });
    expect(get.status).toBe(401);
    expect(get.body.code).toBe('not_signed_in');
    expect(put.body.code).toBe('not_signed_in');
  });

  it('returns defaults, then saves settings', async () => {
    const { aliceAgent, alice } = await twoUsers();
    expect((await aliceAgent.get('/v1/me/profile')).body).toEqual({
      wallet: alice.address,
      speechMode: 'screen-reader',
      voiceRate: 1,
      alertThresholdPct: 3,
    });
    const res = await aliceAgent
      .put('/v1/me/profile')
      .send({ speechMode: 'voice', voiceRate: 1.5 });
    expect(res.body).toMatchObject({ speechMode: 'voice', voiceRate: 1.5, alertThresholdPct: 3 });
  });

  it.each([
    [{ speechMode: 'loud' }],
    [{ voiceRate: 9 }],
    [{ alertThresholdPct: -1 }],
    [{ alertThresholdPct: '3' }],
  ])('rejects invalid settings %j', async (body) => {
    const { aliceAgent } = await twoUsers();
    const res = await aliceAgent.put('/v1/me/profile').send(body);
    expect(res.status).toBe(400);
  });
});

describe('INV-10 own data only', () => {
  it('two users each see only their own settings', async () => {
    const { aliceAgent, bobAgent, alice, bob } = await twoUsers();
    await aliceAgent.put('/v1/me/profile').send({ speechMode: 'voice' });
    await bobAgent.put('/v1/me/profile').send({ alertThresholdPct: 10 });
    const a = (await aliceAgent.get('/v1/me/profile')).body;
    const b = (await bobAgent.get('/v1/me/profile')).body;
    expect(a).toMatchObject({ wallet: alice.address, speechMode: 'voice', alertThresholdPct: 3 });
    expect(b).toMatchObject({
      wallet: bob.address,
      speechMode: 'screen-reader',
      alertThresholdPct: 10,
    });
  });

  it('ignores a wallet named in the body or the URL', async () => {
    const { aliceAgent, bobAgent, store, alice, bob } = await twoUsers();
    await aliceAgent
      .put(`/v1/me/profile?wallet=${bob.address}`)
      .send({ wallet: bob.address, speechMode: 'voice' });
    expect(store.data.profiles.get(bob.address)).toBeUndefined();
    expect(store.data.profiles.get(alice.address).speechMode).toBe('voice');
    const peek = await aliceAgent.get(`/v1/me/profile?wallet=${bob.address}`);
    expect(peek.body.wallet).toBe(alice.address);
    expect((await bobAgent.get('/v1/me/profile')).body.speechMode).toBe('screen-reader');
  });

  it('a forged session cookie gives no access', async () => {
    const { app } = await twoUsers();
    const res = await request(app).get('/v1/me/profile').set('Cookie', 'earshot_session=forged');
    expect(res.body.code).toBe('not_signed_in');
  });
});
