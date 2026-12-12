import { earshotApi } from '../../api/earshotApi.js';
import {
  READ_ONLY_END,
  SIGNING_NOW,
  buildReadBack,
  buildResult,
} from '../../core/trade/readBack.js';
import { SWAP_CONFIRM_WINDOW_MS } from '../../core/trade/config.js';
import { resolveSwap } from './resolveSwap.js';

export const swapKind = Object.freeze({
  name: 'swap',
  label: 'swap',
  needsSession: false,
  confirmWindowMs: SWAP_CONFIRM_WINDOW_MS,
  refreshBeforeSign: true,
  startText: 'Getting a quote.',
  readOnlyEnd: READ_ONLY_END,
  signingText: SIGNING_NOW,
  unconfirmed: {
    code: 'swap_failed',
    message: 'I could not confirm whether the swap landed.',
    retryable: true,
    nextAction: 'Check your wallet history before trying again.',
  },
  async prepare(slots, ctx) {
    const wallet = await earshotApi.getWallet(ctx.target);
    return resolveSwap(slots, wallet.holdings);
  },
  choose(partial, candidate) {
    return { ...partial, mintOut: candidate.mint };
  },
  quote(resolved, ctx) {
    return earshotApi.swapQuote({
      mintIn: resolved.mintIn,
      mintOut: resolved.mintOut,
      amountIn: resolved.amountIn.toString(),
      ...(ctx.readOnly ? { address: ctx.target } : {}),
    });
  },
  readBack: buildReadBack,
  async transaction(quote) {
    return { transaction: quote.transaction };
  },
  send(quote, signedTransaction) {
    return earshotApi.swapExecute({ requestId: quote.requestId, signedTransaction });
  },
  resultText: buildResult,
  resultLink: (result) => result.signature,
});
