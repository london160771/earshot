import { earshotApi } from '../../api/earshotApi.js';
import { amountInBaseUnits, spendable } from '../../core/trade/amountIn.js';
import { KNOWN_TOKENS } from '../../core/trade/config.js';
import { parseUnits } from '../../core/trade/units.js';
import { isSolanaAddress } from '../../core/base58.js';
import { tokenName } from '../../core/summary/speakable.js';
import { findHolding } from '../../core/tokens.js';

const NEED_FUNDS = 'You need SOL or USDC to buy with. Nothing was sent.';

const known = (text) => KNOWN_TOKENS[(text ?? '').toLowerCase()] ?? null;

export function buyingHolding(holdings, amount) {
  const usdc = holdings.find((h) => h.mint === KNOWN_TOKENS.usdc.mint);
  const wanted = parseUnits(amount.value, KNOWN_TOKENS.usdc.decimals);
  if (usdc && wanted !== null && spendable(usdc) >= wanted) return usdc;
  return holdings.find((h) => h.native) ?? usdc ?? null;
}

export async function outputMint(text, holdings) {
  if (!text) return { status: 'one', mint: KNOWN_TOKENS.usdc.mint };
  const held = findHolding(holdings, text);
  if (held) return { status: 'one', mint: held.mint };
  const listed = known(text);
  if (listed) return { status: 'one', mint: listed.mint };
  if (isSolanaAddress(text.trim())) return { status: 'one', mint: text.trim() };
  const result = await earshotApi.searchTokens(text.trim(), { purpose: 'trade' });
  if (result.status === 'one') return { status: 'one', mint: result.token.mint };
  return { status: 'many', query: text.trim(), candidates: result.candidates };
}

async function heldByName(holdings, text) {
  const held = findHolding(holdings, text);
  if (held || known(text) || isSolanaAddress(text.trim())) return held;
  const found = await earshotApi.searchTokens(text.trim(), { purpose: 'trade' }).catch(() => null);
  return found?.status === 'one' ? findHolding(holdings, found.token.mint) : null;
}

export async function resolveSwap(slots, holdings) {
  const holdingIn = slots.from
    ? await heldByName(holdings, slots.from)
    : buyingHolding(holdings, slots.amount);
  if (!holdingIn) {
    const name = slots.from ? (known(slots.from)?.symbol ?? slots.from.toUpperCase()) : null;
    return {
      status: 'ask',
      message: name ? `You don't hold any ${name}. Nothing was sent.` : NEED_FUNDS,
    };
  }
  const amount = amountInBaseUnits(slots.amount, holdingIn);
  if (!amount.ok) return { status: 'ask', message: amount.message };
  const partial = { mintIn: holdingIn.mint, amountIn: amount.amount, nameIn: tokenName(holdingIn) };
  const out = await outputMint(slots.to, holdings);
  if (out.status === 'many')
    return { status: 'choose', partial, query: out.query, candidates: out.candidates };
  if (out.mint === holdingIn.mint)
    return { status: 'ask', message: 'Choose two different tokens.' };
  return { status: 'ok', resolved: { ...partial, mintOut: out.mint } };
}
