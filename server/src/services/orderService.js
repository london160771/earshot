import { sameMessage } from '../core/transactionMessage.js';
import { EarshotError } from '../errors.js';
import {
  ORDER_LIFETIME_MS,
  assertMinimum,
  mintFrom,
  requirePrice,
  summarizeOrder,
  triggerCondition,
  triggerPriceFrom,
} from './orderDraft.js';
import { EXECUTE_WINDOW_MS, QUOTE_TTL_MS } from './swapService.js';
import {
  assertCovered,
  heldAmount,
  orEmpty,
  parseAmountIn,
  tokenInfo,
  valueUsd,
} from './swapQuote.js';

const NOT_FOUND = Object.freeze({
  message: 'That order request expired or is not yours.',
  nextAction: 'Start again.',
});

function pendingStore(now) {
  const entries = new Map();
  return {
    put(id, value) {
      const cutoff = now() - EXECUTE_WINDOW_MS;
      for (const [key, entry] of entries) if (entry.createdAt < cutoff) entries.delete(key);
      entries.set(id, { ...value, createdAt: now() });
    },
    take(id, wallet) {
      const entry = typeof id === 'string' ? entries.get(id) : undefined;
      if (!entry) throw new EarshotError('quote_expired', NOT_FOUND);
      if (entry.wallet !== wallet) throw new EarshotError('not_authorized');
      entries.delete(id);
      if (now() - entry.createdAt > EXECUTE_WINDOW_MS) throw new EarshotError('quote_expired');
      return entry;
    },
  };
}

const UNCONFIRMED_ORDER = Object.freeze({
  message: 'I could not confirm whether the order was placed.',
  nextAction: 'Say read my orders to check before trying again.',
});
const UNCONFIRMED_CANCEL = Object.freeze({
  message: 'I could not confirm the cancel.',
  nextAction: 'Say read my orders to check.',
});

async function settle(unconfirmed, task) {
  try {
    return await task();
  } catch (err) {
    if (err.code === 'auth_failed') throw err;
    throw new EarshotError('provider_unavailable', unconfirmed);
  }
}

function assertSigned(entry, signedTransaction) {
  if (!sameMessage(entry.transaction, signedTransaction)) {
    throw new EarshotError('swap_failed', {
      message: 'The signed transaction does not match what you heard. Nothing was sent.',
      nextAction: 'Start again.',
    });
  }
}

async function storeQuietly(promise) {
  try {
    await promise;
  } catch {
    return;
  }
}

export function createOrderService({ solana, coingecko, trigger, auth, store, now = Date.now }) {
  const drafts = pendingStore(now);
  const cancels = pendingStore(now);

  return {
    async draft({ wallet, mintIn, mintOut, amountIn, triggerMint, triggerPriceUsd }) {
      const inputMint = mintFrom(mintIn);
      const outputMint = mintFrom(mintOut);
      const watchedMint = mintFrom(triggerMint);
      const price = triggerPriceFrom(triggerPriceUsd);
      const amount = parseAmountIn(amountIn);
      const mints = [...new Set([inputMint, outputMint, watchedMint])];
      const [holdings, metadata, prices] = await Promise.all([
        solana.getHoldings(wallet),
        orEmpty(coingecko.getMetadata(mints)),
        coingecko.getPrices(mints),
      ]);
      const held = heldAmount(holdings, inputMint);
      const tokenIn = tokenInfo(inputMint, metadata[inputMint], held?.decimals);
      const tokenOut = tokenInfo(outputMint, metadata[outputMint], null);
      const watched = tokenInfo(watchedMint, metadata[watchedMint], null);
      assertCovered({
        held,
        amountIn: amount,
        mintIn: inputMint,
        symbol: tokenIn.symbol ?? 'that token',
      });
      requirePrice(prices[inputMint], tokenIn.symbol, "check Jupiter's $10 minimum");
      const inValueUsd = valueUsd(amount, tokenIn.decimals, prices[inputMint]);
      assertMinimum(inValueUsd);
      const currentPriceUsd = requirePrice(prices[watchedMint], watched.symbol, 'set a trigger');
      const condition = triggerCondition(price, currentPriceUsd);
      const expiresAtMs = now() + ORDER_LIFETIME_MS;

      const craft = await auth.withToken(wallet, (token) =>
        trigger.craftDeposit(token, {
          inputMint,
          outputMint,
          userAddress: wallet,
          amount: amount.toString(),
          orderType: 'price',
          orderSubType: 'single',
        }),
      );
      if (!craft?.requestId || !craft?.transaction) throw new EarshotError('provider_unavailable');
      const params = {
        inputMint,
        inputAmount: amount.toString(),
        outputMint,
        triggerMint: watchedMint,
        triggerCondition: condition,
        triggerPriceUsd: price,
        expiresAt: expiresAtMs,
      };
      drafts.put(craft.requestId, { wallet, transaction: craft.transaction, params });
      return {
        requestId: craft.requestId,
        transaction: craft.transaction,
        tokenIn,
        tokenOut,
        triggerToken: watched,
        amountIn: amount.toString(),
        inValueUsd,
        triggerPriceUsd: price,
        triggerCondition: condition,
        currentPriceUsd,
        orderExpiresAt: new Date(expiresAtMs).toISOString(),
        quotedAt: new Date(now()).toISOString(),
        expiresAt: new Date(now() + QUOTE_TTL_MS).toISOString(),
        highPriceImpact: false,
        readOnly: false,
        priceSource: 'CoinGecko',
      };
    },

    async create({ wallet, requestId, signedTransaction }) {
      const entry = drafts.take(requestId, wallet);
      assertSigned(entry, signedTransaction);
      const result = await settle(UNCONFIRMED_ORDER, () =>
        auth.withToken(wallet, (token) =>
          trigger.createOrder(token, {
            orderType: 'single',
            depositRequestId: requestId,
            depositSignedTx: signedTransaction,
            userPubkey: wallet,
            ...entry.params,
          }),
        ),
      );
      if (!result?.id) throw new EarshotError('provider_unavailable');
      await storeQuietly(
        store.orders.add({
          wallet,
          orderId: result.id,
          mintIn: entry.params.inputMint,
          mintOut: entry.params.outputMint,
          amountIn: entry.params.inputAmount,
          triggerPrice: entry.params.triggerPriceUsd,
          status: 'open',
          createdAt: new Date(now()),
        }),
      );
      return { id: result.id, txSignature: result.txSignature ?? null };
    },

    async list({ wallet }) {
      const body = await auth.withToken(wallet, (token) => trigger.history(token));
      const orders = Array.isArray(body?.orders) ? body.orders : [];
      const mints = [...new Set(orders.flatMap((o) => [o.inputMint, o.outputMint, o.triggerMint]))];
      const metadata = mints.length ? await orEmpty(coingecko.getMetadata(mints)) : {};
      await Promise.all(
        orders.map((o) => storeQuietly(store.orders.updateStatus(wallet, o.id, o.orderState))),
      );
      return { orders: orders.map((o) => summarizeOrder(o, metadata)) };
    },

    async startCancel({ wallet, id }) {
      if (typeof id !== 'string' || !id) throw new EarshotError('command_not_understood');
      const result = await auth.withToken(wallet, (token) => trigger.cancel(token, id));
      if (!result?.transaction || !result?.requestId)
        throw new EarshotError('provider_unavailable');
      cancels.put(result.requestId, { wallet, id, transaction: result.transaction });
      return { id, transaction: result.transaction, cancelRequestId: result.requestId };
    },

    async confirmCancel({ wallet, id, cancelRequestId, signedTransaction }) {
      const entry = cancels.take(cancelRequestId, wallet);
      if (entry.id !== id) throw new EarshotError('not_authorized');
      assertSigned(entry, signedTransaction);
      const result = await settle(UNCONFIRMED_CANCEL, () =>
        auth.withToken(wallet, (token) =>
          trigger.confirmCancel(token, id, { signedTransaction, cancelRequestId }),
        ),
      );
      await storeQuietly(store.orders.updateStatus(wallet, id, 'cancelled'));
      return { id, txSignature: result?.txSignature ?? null };
    },
  };
}
