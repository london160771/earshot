import { randomBytes } from 'node:crypto';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { createCoingeckoProvider } from './providers/coingecko.js';
import { createCoingeckoMarket } from './providers/coingeckoMarket.js';
import { createCoingeckoRwa } from './providers/coingeckoRwa.js';
import { createJupiterGate, createJupiterProvider } from './providers/jupiter.js';
import { createJupiterTrigger } from './providers/jupiterTrigger.js';
import { createSolanaProvider } from './providers/solana.js';
import { createOrderService } from './services/orderService.js';
import { createSwapService } from './services/swapService.js';
import { createTriggerAuth } from './services/triggerAuth.js';
import { createWalletService } from './services/walletService.js';
import { createMongoStore } from './storage/mongoStore.js';
import { createUnavailableStore } from './storage/unavailableStore.js';

const EPHEMERAL_SECRET_BYTES = 32;

const config = loadConfig();
const secret = config.sessionSecret || randomBytes(EPHEMERAL_SECRET_BYTES).toString('hex');
if (!config.sessionSecret) {
  console.warn('SESSION_SECRET is not set. Using a temporary secret: sessions end on restart.');
}

const store = config.mongodbUri ? createMongoStore(config.mongodbUri) : createUnavailableStore();
store.init().catch((err) => console.error(`MongoDB not reachable yet: ${err.name}`));

const coingecko = createCoingeckoProvider({ config: config.coingecko });
const market = createCoingeckoMarket({ config: config.coingecko });
const rwa = createCoingeckoRwa({ config: config.coingecko, coingecko });
const solana = createSolanaProvider({ rpcUrl: config.solanaRpcUrl });
const walletService = createWalletService({ solana, coingecko });
const jupiterGate = createJupiterGate();
const jupiter = createJupiterProvider({ config: config.jupiter, gate: jupiterGate });
const trigger = createJupiterTrigger({ config: config.jupiter, gate: jupiterGate });
const swapService = createSwapService({ solana, coingecko, jupiter, rwa, store });
const triggerAuth = createTriggerAuth({ trigger });
const orderService = createOrderService({ solana, coingecko, trigger, auth: triggerAuth, store });

const app = createApp({
  config,
  store,
  walletService,
  swapService,
  orderService,
  triggerAuth,
  market,
  coingecko,
  rwa,
  secret,
});

app.listen(config.port, () => {
  console.log(`Earshot API listening on port ${config.port}`);
});
