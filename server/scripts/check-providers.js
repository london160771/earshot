import { JUPITER_BASE_URL, loadConfig } from '../src/config.js';
import { RWA_ASSETS } from '../src/rwaAssets.js';

const BONK_MINT = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const WSOL_MINT = 'So11111111111111111111111111111111111111112';
const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const QUOTE_LAMPORTS = '10000000';
const TIMEOUT_MS = 10000;
const PAID_PLAN_STATUSES = new Set([401, 403]);

const config = loadConfig();
const results = [];

function record(item, name, status, detail) {
  results.push({ item, name, status, detail });
}

async function getJson(url, headers = {}) {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
  const body = await res.json().catch(() => null);
  return { status: res.status, body };
}

function coingeckoHeaders() {
  return { [config.coingecko.keyHeader]: config.coingecko.apiKey };
}

async function checkCoingeckoPrice() {
  const url = `${config.coingecko.baseUrl}/onchain/simple/networks/solana/token_price/${BONK_MINT}`;
  const { status, body } = await getJson(url, coingeckoHeaders());
  const price = body?.data?.attributes?.token_prices?.[BONK_MINT];
  if (status === 200 && price)
    return record(1, 'CoinGecko onchain token price (BONK)', 'PASS', `HTTP 200, price present`);
  record(1, 'CoinGecko onchain token price (BONK)', 'FAIL', `HTTP ${status}`);
}

async function topPoolAddress() {
  const url = `${config.coingecko.baseUrl}/onchain/networks/solana/tokens/${BONK_MINT}/pools?page=1`;
  const { status, body } = await getJson(url, coingeckoHeaders());
  const id = body?.data?.[0]?.attributes?.address;
  if (status !== 200 || !id) throw new Error(`top pools HTTP ${status}`);
  return id;
}

async function checkCoingeckoTokenOhlcv() {
  const url = `${config.coingecko.baseUrl}/onchain/networks/solana/tokens/${BONK_MINT}/ohlcv/day?limit=7`;
  const { status, body } = await getJson(url, coingeckoHeaders());
  const list = body?.data?.attributes?.ohlcv_list;
  if (status === 200 && list?.length)
    return record(1, 'CoinGecko token OHLCV (BONK)', 'PASS', `HTTP 200, ${list.length} candles`);
  if (PAID_PLAN_STATUSES.has(status))
    return record(
      1,
      'CoinGecko token OHLCV (BONK)',
      'NEEDS PAID PLAN',
      `HTTP ${status} on ${config.coingecko.tier} tier`,
    );
  record(1, 'CoinGecko token OHLCV (BONK)', 'FAIL', `HTTP ${status}`);
}

async function checkCoingeckoPoolOhlcv() {
  const pool = await topPoolAddress();
  const url = `${config.coingecko.baseUrl}/onchain/networks/solana/pools/${pool}/ohlcv/day?limit=7&token=${BONK_MINT}`;
  const { status, body } = await getJson(url, coingeckoHeaders());
  const list = body?.data?.attributes?.ohlcv_list;
  if (status === 200 && list?.length)
    return record(
      1,
      'CoinGecko pool OHLCV via top BONK pool (fallback)',
      'PASS',
      `HTTP 200, ${list.length} candles`,
    );
  record(1, 'CoinGecko pool OHLCV via top BONK pool (fallback)', 'FAIL', `HTTP ${status}`);
}

async function checkJupiterQuote() {
  const url = `${JUPITER_BASE_URL}/swap/v2/order?inputMint=${WSOL_MINT}&outputMint=${USDC_MINT}&amount=${QUOTE_LAMPORTS}`;
  const { status, body } = await getJson(url, { 'x-api-key': config.jupiter.apiKey });
  if (status === 200 && body?.outAmount)
    return record(
      2,
      'Jupiter Swap v2 order quote (0.01 SOL to USDC)',
      'PASS',
      `HTTP 200, outAmount present`,
    );
  record(2, 'Jupiter Swap v2 order quote (0.01 SOL to USDC)', 'FAIL', `HTTP ${status}`);
}

async function checkSolanaRpc() {
  const res = await fetch(config.solanaRpcUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getSlot' }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const body = await res.json().catch(() => null);
  if (res.ok && Number.isInteger(body?.result))
    return record('-', 'Solana RPC getSlot', 'PASS', 'slot returned');
  record('-', 'Solana RPC getSlot', 'FAIL', `HTTP ${res.status}`);
}

async function rwaListsMint(asset) {
  if (asset.referenceSource !== 'rwa') {
    const url = `${config.coingecko.baseUrl}/coins/${asset.referenceId}`;
    const { status, body } = await getJson(url, coingeckoHeaders());
    return status === 200 && body?.platforms?.solana === asset.mint;
  }
  const url = `${config.coingecko.baseUrl}/rwas/${asset.referenceId}?tokens=true`;
  const { status, body } = await getJson(url, coingeckoHeaders());
  return status === 200 && (body?.tokens ?? []).some((t) => t.platforms?.solana === asset.mint);
}

async function checkRwaAssets() {
  const name = 'CoinGecko lists every curated stock and RWA mint under its reference';
  const missing = [];
  for (const asset of RWA_ASSETS) if (!(await rwaListsMint(asset))) missing.push(asset.symbol);
  if (missing.length === 0)
    return record('F14', name, 'PASS', `${RWA_ASSETS.length} assets confirmed`);
  record('F14', name, 'FAIL', `not confirmed: ${missing.join(', ')}`);
}

async function run(name, item, required, check) {
  if (!required) return record(item, name, 'KEY MISSING', 'set the env var named in .env.example');
  try {
    await check();
  } catch (err) {
    record(item, name, 'FAIL', err.name === 'TimeoutError' ? 'timed out' : err.message);
  }
}

await run('CoinGecko onchain token price (BONK)', 1, config.coingecko.apiKey, checkCoingeckoPrice);
await run('CoinGecko token OHLCV (BONK)', 1, config.coingecko.apiKey, checkCoingeckoTokenOhlcv);
await run('CoinGecko pool OHLCV (fallback)', 1, config.coingecko.apiKey, checkCoingeckoPoolOhlcv);
await run('CoinGecko RWA curated list', 'F14', config.coingecko.apiKey, checkRwaAssets);
await run('Jupiter Swap v2 order quote', 2, config.jupiter.apiKey, checkJupiterQuote);
await run('Solana RPC getSlot', '-', config.solanaRpcUrl, checkSolanaRpc);

console.log(`Gate 0 provider check (CoinGecko tier: ${config.coingecko.tier})`);
for (const r of results) console.log(`[${r.status}] Gate ${r.item} · ${r.name} · ${r.detail}`);
console.log('Gate 3 (wallet pop-up with a screen reader) is a manual test for Adesope.');
process.exitCode = results.some((r) => r.status === 'FAIL') ? 1 : 0;
