import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createMongoStore } from '../src/storage/mongoStore.js';
import { createTestApp, signIn } from './helpers/testApp.js';
import { createTestWallet } from './helpers/wallets.js';

const STARTUP_TIMEOUT_MS = 120000;
let mongo;
let store;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  store = createMongoStore(mongo.getUri('earshot-test'));
  await store.init();
}, STARTUP_TIMEOUT_MS);

afterAll(async () => {
  await store?.close();
  await mongo?.stop();
});

describe('Mongo store (real driver)', () => {
  it('consumes a challenge only once and never after expiry', async () => {
    const now = new Date('2027-01-01T00:00:00Z');
    await store.challenges.create({
      nonce: 'n1',
      wallet: 'w',
      message: 'm',
      expiresAt: new Date(now.getTime() + 1000),
    });
    expect(await store.challenges.consume('n1', now)).toMatchObject({ nonce: 'n1', wallet: 'w' });
    expect(await store.challenges.consume('n1', now)).toBeNull();
    await store.challenges.create({ nonce: 'n2', wallet: 'w', message: 'm', expiresAt: now });
    expect(await store.challenges.consume('n2', now)).toBeNull();
  });

  it('rejects a duplicate nonce', async () => {
    const record = { nonce: 'dup', wallet: 'w', message: 'm', expiresAt: new Date() };
    await store.challenges.create(record);
    await expect(store.challenges.create(record)).rejects.toThrow();
  });

  it('keeps two users fully separate end to end (INV-10)', async () => {
    const { app } = createTestApp({ store, clock: { now: Date.now() } });
    const alice = createTestWallet();
    const bob = createTestWallet();
    const aliceAgent = request.agent(app);
    const bobAgent = request.agent(app);
    await signIn(aliceAgent, alice);
    await signIn(bobAgent, bob);
    await aliceAgent.put('/v1/me/profile').send({ speechMode: 'voice', wallet: bob.address });
    expect((await aliceAgent.get('/v1/me/profile')).body).toMatchObject({
      wallet: alice.address,
      speechMode: 'voice',
    });
    expect((await bobAgent.get('/v1/me/profile')).body).toMatchObject({
      wallet: bob.address,
      speechMode: 'screen-reader',
    });
  });

  it('stores watchlists per wallet with a unique wallet + mint pair', async () => {
    const record = {
      wallet: 'w1',
      mint: 'm1',
      symbol: 'A',
      name: 'A',
      soundId: 0,
      addedAt: new Date(),
    };
    await store.watchlists.add(record);
    await store.watchlists.add({ ...record, soundId: 5 });
    await store.watchlists.add({ ...record, wallet: 'w2' });
    expect(await store.watchlists.list('w1')).toEqual([
      { mint: 'm1', symbol: 'A', name: 'A', soundId: 0, addedAt: record.addedAt },
    ]);
    await store.watchlists.remove('w1', 'm1');
    expect(await store.watchlists.list('w1')).toEqual([]);
    expect(await store.watchlists.list('w2')).toHaveLength(1);
  });
});
