import { ApiError, earshotApi } from '../../api/earshotApi.js';
import {
  buildCancelDone,
  buildCancelReadBack,
  buildOrderPlaced,
  buildOrderReadBack,
  openOrders,
} from '../../core/trade/orderText.js';
import { withOrderLogin } from './jupiterLogin.js';
import { resolveOrder } from './resolveOrder.js';

const ORDER_SIGNING =
  'Confirmed twice. Opening your wallet to sign the order deposit. Nothing moves until you approve it there.';
const CANCEL_SIGNING =
  'Confirmed twice. Stopping the order. Your wallet will ask you to sign the withdrawal.';
const NO_SUCH_ORDER = (count) =>
  count === 0
    ? 'You have no open limit orders.'
    : `You have ${count} open limit ${count === 1 ? 'order' : 'orders'}. Say cancel order and a number from 1 to ${count}.`;

export const orderKind = Object.freeze({
  name: 'order',
  label: 'limit order',
  needsSession: true,
  startText: 'Preparing the limit order.',
  signingText: ORDER_SIGNING,
  unconfirmed: {
    code: 'provider_unavailable',
    message: 'I could not confirm whether the order was placed.',
    retryable: true,
    nextAction: 'Say read my orders to check before trying again.',
  },
  async prepare(slots, ctx) {
    const wallet = await earshotApi.getWallet(ctx.target);
    return resolveOrder(slots, wallet.holdings);
  },
  choose(partial, candidate) {
    return { ...partial, mintOut: candidate.mint, triggerMint: candidate.mint };
  },
  quote(resolved, ctx) {
    return withOrderLogin(ctx, () =>
      earshotApi.draftOrder({
        mintIn: resolved.mintIn,
        mintOut: resolved.mintOut,
        amountIn: resolved.amountIn.toString(),
        triggerMint: resolved.triggerMint,
        triggerPriceUsd: resolved.triggerPriceUsd,
      }),
    );
  },
  readBack: buildOrderReadBack,
  async transaction(quote) {
    return { transaction: quote.transaction };
  },
  send(quote, signedTransaction) {
    return earshotApi.createOrder({ requestId: quote.requestId, signedTransaction });
  },
  resultText: buildOrderPlaced,
  resultLink: (result) => result.txSignature,
});

export const cancelOrderKind = Object.freeze({
  name: 'cancelOrder',
  label: 'cancel',
  needsSession: true,
  startText: 'Finding your order.',
  rejectedAfterPrepare: {
    code: 'wallet_rejected',
    message:
      'The order is stopped and will not fill, but your tokens are still in the order vault.',
    retryable: false,
    nextAction: 'Say cancel order again to get them back.',
  },
  signingText: CANCEL_SIGNING,
  unconfirmed: {
    code: 'provider_unavailable',
    message: 'I could not confirm the cancel.',
    retryable: true,
    nextAction: 'Say read my orders to check.',
  },
  async prepare(slots, ctx) {
    const { orders } = await withOrderLogin(ctx, () => earshotApi.getOrders());
    const open = openOrders(orders);
    const order = open[slots.index - 1];
    if (!order) return { status: 'ask', message: NO_SUCH_ORDER(open.length) };
    return { status: 'ok', resolved: { order, number: slots.index } };
  },
  async quote(resolved) {
    return { ...resolved, highPriceImpact: false, readOnly: false };
  },
  readBack: buildCancelReadBack,
  async transaction(quote, ctx) {
    const started = await withOrderLogin(ctx, () => earshotApi.startCancelOrder(quote.order.id));
    if (!started.transaction) throw new ApiError(cancelOrderKind.unconfirmed);
    return { transaction: started.transaction, cancelRequestId: started.cancelRequestId };
  },
  send(quote, signedTransaction, prepared) {
    return earshotApi.confirmCancelOrder(quote.order.id, {
      cancelRequestId: prepared.cancelRequestId,
      signedTransaction,
    });
  },
  resultText: (quote) => buildCancelDone(quote),
  resultLink: (result) => result.txSignature,
});
