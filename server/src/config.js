const COINGECKO_TIERS = Object.freeze({
  pro: { baseUrl: 'https://pro-api.coingecko.com/api/v3', keyHeader: 'x-cg-pro-api-key' },
  demo: { baseUrl: 'https://api.coingecko.com/api/v3', keyHeader: 'x-cg-demo-api-key' },
});

const DEFAULT_PORT = 8787;
const DEFAULT_CLIENT_ORIGIN = 'http://localhost:5173';

export const JUPITER_BASE_URL = 'https://api.jup.ag';

export function loadConfig(env = process.env) {
  const tier = env.COINGECKO_API_TIER === 'pro' ? 'pro' : 'demo';
  return Object.freeze({
    port: Number(env.PORT) || DEFAULT_PORT,
    clientOrigin: env.CLIENT_ORIGIN || DEFAULT_CLIENT_ORIGIN,
    coingecko: Object.freeze({
      tier,
      apiKey: env.COINGECKO_API_KEY || '',
      ...COINGECKO_TIERS[tier],
    }),
    solanaRpcUrl: env.SOLANA_RPC_URL || '',
    jupiter: Object.freeze({ baseUrl: JUPITER_BASE_URL, apiKey: env.JUPITER_API_KEY || '' }),
    mongodbUri: env.MONGODB_URI || '',
    sessionSecret: env.SESSION_SECRET || '',
    demoWalletAddress: env.DEMO_WALLET_ADDRESS || '',
  });
}

export function providerStatus(config) {
  return {
    coingecko: { configured: Boolean(config.coingecko.apiKey), tier: config.coingecko.tier },
    solana: { configured: Boolean(config.solanaRpcUrl) },
    jupiter: { configured: Boolean(config.jupiter.apiKey) },
    mongodb: { configured: Boolean(config.mongodbUri) },
  };
}
