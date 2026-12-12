export const QUOTE_TTL_MS = 30 * 1000;
export const SWAP_CONFIRM_WINDOW_MS = 120 * 1000;
export const REFRESH_TOLERANCE_BPS = 50n;
export const BPS_SCALE = 10000n;
export const MIN_CONFIRM_GAP_MS = 600;
export const HIGH_PRICE_IMPACT_PCT = 5;
export const SOL_FEE_RESERVE_LAMPORTS = 10_000_000n;
export const USD_DECIMALS = 6;
export const BPS_PER_PERCENT = 100;
export const SIGNATURE_EDGE = 4;

export const KNOWN_TOKENS = Object.freeze({
  sol: { mint: 'So11111111111111111111111111111111111111112', symbol: 'SOL', decimals: 9 },
  solana: { mint: 'So11111111111111111111111111111111111111112', symbol: 'SOL', decimals: 9 },
  usdc: {
    mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    symbol: 'USDC',
    decimals: 6,
    stable: true,
  },
  usdt: {
    mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
    symbol: 'USDT',
    decimals: 6,
    stable: true,
  },
});

export const STABLE_MINTS = new Set(
  Object.values(KNOWN_TOKENS)
    .filter((t) => t.stable)
    .map((t) => t.mint),
);
