import { createApp } from '../../src/app.js';
import { loadConfig } from '../../src/config.js';
import { createMemoryStore } from './memoryStore.js';

export const TEST_SECRET = 'test-session-secret';

export function createTestApp({
  store = createMemoryStore(),
  walletService,
  swapService,
  orderService,
  triggerAuth,
  market,
  coingecko,
  rwa,
  clock,
  env = {},
} = {}) {
  const time = clock ?? { now: 1_800_000_000_000 };
  const app = createApp({
    config: loadConfig({ CLIENT_ORIGIN: 'http://localhost:5173', ...env }),
    logger: { error: () => {} },
    store,
    walletService: walletService ?? { readWallet: async () => ({}) },
    swapService,
    orderService,
    triggerAuth,
    market,
    coingecko,
    rwa,
    secret: TEST_SECRET,
    now: () => time.now,
  });
  return { app, store, clock: time };
}

export async function signIn(agent, wallet) {
  const challenge = await agent.post('/v1/auth/challenge').send({ wallet: wallet.address });
  return agent.post('/v1/auth/verify').send({
    wallet: wallet.address,
    nonce: challenge.body.nonce,
    signature: wallet.signMessage(challenge.body.message),
  });
}
