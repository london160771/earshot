import { isSolanaAddress } from '../core/address.js';
import { walletChange } from '../core/walletChanges.js';
import { walletChangeText } from '../core/walletChangeText.js';
import { EarshotError } from '../errors.js';
import { storeQuietly } from '../storage/quiet.js';
import { rwaTradeCheck } from './rwaTradeCheck.js';
import {
  HIGH_PRICE_IMPACT_PCT,
  assertCovered,
  assertOrderBuilt,
  heldAmount,
  networkFeeLamports,
  parseAmountIn,
  priceImpactPercent,
  orEmpty,
  tokenInfo,
  valueUsd,
} from './swapQuote.js';

export const QUOTE_TTL_MS = 30 * 1000;
export const EXECUTE_WINDOW_MS = 120 * 1000;
const MAX_PENDING = 5000;
const MS_PER_SECOND = 1000;
const EXPIRED_CODES = new Set([-1, -1005, -2003]);
const UNCONFIRMED = Object.freeze({
  message: 'I could not confirm whether the swap landed.',
  nextAction: 'Check your wallet history before trying again.',
});

function mintFrom(value) {
  if (!isSolanaAddress(value)) throw new EarshotError('unknown_token');
  return value;
}

const NO_STORE = Object.freeze({ swaps: { add: () => Promise.reject(new Error('no store')) } });

function swapRecord(wallet, entry, result, at) {
  return {
    wallet,
    signature: result.signature,
    mintIn: entry.tokenIn.mint,
    mintOut: entry.tokenOut.mint,
    symbolIn: entry.tokenIn.symbol,
    symbolOut: entry.tokenOut.symbol,
    decimalsIn: entry.tokenIn.decimals,
    decimalsOut: entry.tokenOut.decimals,
    amountIn: result.amountIn,
    amountOut: result.amountOut,
    at,
  };
}

export function createSwapService({
  solana,
  coingecko,
  jupiter,
  rwa = null,
  store = NO_STORE,
  now = Date.now,
}) {
  const pending = new Map();

  function prune() {
    const cutoff = now() - EXECUTE_WINDOW_MS;
    for (const [id, entry] of pending) if (entry.createdAt < cutoff) pending.delete(id);
    while (pending.size >= MAX_PENDING) pending.delete(pending.keys().next().value);
  }

  return {
    async quote({ wallet, readOnly, mintIn, mintOut, amountIn }) {
      const inputMint = mintFrom(mintIn);
      const outputMint = mintFrom(mintOut);
      if (inputMint === outputMint) {
        throw new EarshotError('command_not_understood', {
          message: 'Choose two different tokens.',
          nextAction: 'Say the swap again.',
        });
      }
      const amount = parseAmountIn(amountIn);
      const [holdings, metadata, prices] = await Promise.all([
        solana.getHoldings(wallet),
        orEmpty(coingecko.getMetadata([inputMint, outputMint])),
        orEmpty(coingecko.getPrices([inputMint])),
      ]);
      const held = heldAmount(holdings, inputMint);
      const tokenIn = tokenInfo(inputMint, metadata[inputMint], held?.decimals);
      const tokenOut = tokenInfo(outputMint, metadata[outputMint], null);
      assertCovered({
        held,
        amountIn: amount,
        mintIn: inputMint,
        symbol: tokenIn.symbol ?? 'that token',
      });

      const order = await jupiter.order({
        inputMint,
        outputMint,
        amount: amount.toString(),
        taker: readOnly ? null : wallet,
      });
      if (!readOnly) assertOrderBuilt(order);
      if (!order.requestId || !/^\d+$/.test(order.outAmount ?? '')) {
        throw new EarshotError('provider_unavailable');
      }

      const createdAt = now();
      if (!readOnly) {
        prune();
        pending.set(order.requestId, {
          wallet,
          transaction: order.transaction,
          createdAt,
          tokenIn,
          tokenOut,
          amountIn: amount.toString(),
          amountOut: order.outAmount,
        });
      }
      const impact = priceImpactPercent(order);
      const inValueUsd = valueUsd(amount, tokenIn.decimals, prices[inputMint]);
      const rwaCheck = await rwaTradeCheck({
        rwa,
        mintIn: inputMint,
        mintOut: outputMint,
        tradeUsd: inValueUsd,
      });
      return {
        requestId: order.requestId,
        readOnly,
        transaction: readOnly ? null : order.transaction,
        tokenIn,
        tokenOut,
        amountIn: amount.toString(),
        amountOut: order.outAmount,
        minAmountOut: /^\d+$/.test(order.otherAmountThreshold ?? '')
          ? order.otherAmountThreshold
          : order.outAmount,
        inValueUsd,
        priceImpactPct: impact,
        highPriceImpact: impact === null || impact > HIGH_PRICE_IMPACT_PCT,
        feeBps: Number.isInteger(order.feeBps) ? order.feeBps : null,
        slippageBps: Number.isInteger(order.slippageBps) ? order.slippageBps : null,
        guaranteedPrice: order.guaranteedPrice === true,
        networkFeeLamports: readOnly ? null : networkFeeLamports(order),
        quotedAt: new Date(createdAt).toISOString(),
        expiresAt: new Date(createdAt + QUOTE_TTL_MS).toISOString(),
        priceSource: 'CoinGecko',
        rwa: rwaCheck,
      };
    },

    async execute({ wallet, requestId, signedTransaction }) {
      const entry = typeof requestId === 'string' ? pending.get(requestId) : undefined;
      if (!entry) throw new EarshotError('quote_expired');
      if (entry.wallet !== wallet) throw new EarshotError('not_authorized');
      pending.delete(requestId);
      if (now() - entry.createdAt > EXECUTE_WINDOW_MS) throw new EarshotError('quote_expired');
      const change = walletChange(entry.transaction, signedTransaction);
      if (!change.ok) {
        throw new EarshotError('swap_failed', {
          message: walletChangeText(change),
          nextAction: 'Start the swap again.',
        });
      }
      let result;
      try {
        result = await jupiter.execute({ signedTransaction, requestId });
      } catch {
        throw new EarshotError('swap_failed', UNCONFIRMED);
      }
      if (result.status === 'Success' && result.signature) {
        const landed = {
          status: 'success',
          signature: result.signature,
          amountIn: result.totalInputAmount ?? result.inputAmountResult ?? null,
          amountOut: result.totalOutputAmount ?? result.outputAmountResult ?? null,
        };
        const record = swapRecord(
          wallet,
          entry,
          {
            ...landed,
            amountIn: landed.amountIn ?? entry.amountIn,
            amountOut: landed.amountOut ?? entry.amountOut,
          },
          new Date(now()),
        );
        return { ...landed, historySaved: await storeQuietly(store.swaps.add(record)) };
      }
      if (EXPIRED_CODES.has(result.code)) {
        const seconds = Math.round((now() - entry.createdAt) / MS_PER_SECOND);
        throw new EarshotError('quote_expired', {
          message: `The quote expired before the swap landed. Nothing was swapped. Jupiter code ${result.code}, ${seconds} seconds after the quote.`,
          nextAction: 'Start the swap again.',
        });
      }
      throw new EarshotError('swap_failed', {
        message: `The swap did not go through. Jupiter code ${Number(result.code) || 'unknown'}.`,
      });
    },
  };
}
