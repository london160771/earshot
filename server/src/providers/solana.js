import { EarshotError } from '../errors.js';
import { fetchJson } from './http.js';

export const TOKEN_PROGRAM_ID = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
export const TOKEN_2022_PROGRAM_ID = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
export const WSOL_MINT = 'So11111111111111111111111111111111111111112';
export const SOL_DECIMALS = 9;

export function createSolanaProvider({ rpcUrl, fetchImpl = fetch }) {
  async function rpc(method, params) {
    if (!rpcUrl) throw new EarshotError('rpc_unavailable');
    const body = await fetchJson(fetchImpl, rpcUrl, {
      errorCode: 'rpc_unavailable',
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    });
    if (body?.error || body?.result === undefined) throw new EarshotError('rpc_unavailable');
    return body.result;
  }

  async function tokenAccounts(owner, programId) {
    const result = await rpc('getTokenAccountsByOwner', [
      owner,
      { programId },
      { encoding: 'jsonParsed', commitment: 'confirmed' },
    ]);
    return result.value.map((entry) => ({ ...entry.account.data.parsed.info, programId }));
  }

  return {
    async getHoldings(owner) {
      const [balance, classic, token2022] = await Promise.all([
        rpc('getBalance', [owner, { commitment: 'confirmed' }]),
        tokenAccounts(owner, TOKEN_PROGRAM_ID),
        tokenAccounts(owner, TOKEN_2022_PROGRAM_ID),
      ]);
      return {
        lamports: String(balance.value),
        tokens: aggregateByMint([...classic, ...token2022]),
      };
    },
    async ping() {
      await rpc('getSlot', []);
      return true;
    },
  };
}

export function aggregateByMint(accounts) {
  const byMint = new Map();
  for (const info of accounts) {
    const { mint, tokenAmount, programId } = info;
    const current = byMint.get(mint);
    const amount = BigInt(tokenAmount.amount) + (current ? BigInt(current.amount) : 0n);
    byMint.set(mint, {
      mint,
      amount: amount.toString(),
      decimals: tokenAmount.decimals,
      programId,
    });
  }
  return [...byMint.values()].filter(
    (t) => BigInt(t.amount) > 0n && !(t.decimals === 0 && t.amount === '1'),
  );
}
