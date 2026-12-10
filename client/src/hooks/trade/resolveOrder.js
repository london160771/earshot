import { amountInBaseUnits } from '../../core/trade/amountIn.js';
import { KNOWN_TOKENS } from '../../core/trade/config.js';
import { tokenName } from '../../core/summary/speakable.js';
import { findHolding } from '../../core/tokens.js';
import { buyingHolding, outputMint } from './resolveSwap.js';

const SELL_AMOUNT = 'Say how much to sell, for example: sell all my WIF if it hits 3 dollars.';
const BUY_AMOUNT = 'Say how much to spend, for example: buy 20 dollars of SOL if it drops to 120.';

function priceOf(slots) {
  const price = Number(slots.triggerPriceUsd);
  return Number.isFinite(price) && price > 0 ? price : null;
}

async function sellOrder(slots, holdings, triggerPriceUsd) {
  const holding = findHolding(holdings, slots.token);
  if (!holding)
    return { status: 'ask', message: `You don't hold any ${slots.token.toUpperCase()}.` };
  if (!slots.amount) return { status: 'ask', message: SELL_AMOUNT };
  const amount = amountInBaseUnits(slots.amount, holding);
  if (!amount.ok) return { status: 'ask', message: amount.message };
  const out = KNOWN_TOKENS.usdc.mint === holding.mint ? KNOWN_TOKENS.sol : KNOWN_TOKENS.usdc;
  return {
    status: 'ok',
    resolved: {
      mintIn: holding.mint,
      mintOut: out.mint,
      triggerMint: holding.mint,
      amountIn: amount.amount,
      triggerPriceUsd,
      nameIn: tokenName(holding),
    },
  };
}

async function buyOrder(slots, holdings, triggerPriceUsd) {
  if (slots.amount?.kind !== 'usd') return { status: 'ask', message: BUY_AMOUNT };
  const holding = buyingHolding(holdings, slots.amount);
  if (!holding) return { status: 'ask', message: 'You need SOL or USDC to buy with.' };
  const amount = amountInBaseUnits(slots.amount, holding);
  if (!amount.ok) return { status: 'ask', message: amount.message };
  const partial = { mintIn: holding.mint, amountIn: amount.amount, triggerPriceUsd };
  const out = await outputMint(slots.token, holdings);
  if (out.status === 'many')
    return { status: 'choose', partial, query: out.query, candidates: out.candidates };
  if (out.mint === holding.mint) return { status: 'ask', message: 'Choose two different tokens.' };
  return { status: 'ok', resolved: { ...partial, mintOut: out.mint, triggerMint: out.mint } };
}

export async function resolveOrder(slots, holdings) {
  const triggerPriceUsd = priceOf(slots);
  if (triggerPriceUsd === null) return { status: 'ask', message: 'Say the trigger price again.' };
  return slots.side === 'buy'
    ? buyOrder(slots, holdings, triggerPriceUsd)
    : sellOrder(slots, holdings, triggerPriceUsd);
}
