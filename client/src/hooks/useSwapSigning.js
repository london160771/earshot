import { useCallback } from 'react';
import { earshotApi } from '../api/earshotApi.js';
import { base64ToBytes, bytesToBase64 } from '../core/trade/base64.js';
import { buildResult, READ_ONLY_END, SIGNING_NOW } from '../core/trade/readBack.js';
import { transition } from '../core/trade/stateMachine.js';
import { canSignTransactions, signTransaction } from '../wallet/walletStandard.js';

const NOT_CONNECTED = {
  code: 'wallet_not_connected',
  message: 'Your wallet is not connected in this tab. Nothing was sent.',
  retryable: false,
  nextAction: 'Press K to connect it, then start the swap again.',
};
const REJECTED = {
  code: 'wallet_rejected',
  message: 'Your wallet rejected the request. Nothing was sent.',
  retryable: false,
  nextAction: 'Start again if you want.',
};
const SUBMITTED = 'Signed. Sending to Solana and waiting for confirmation.';
const KNOWN_RESULT_CODES = new Set(['swap_failed', 'quote_expired', 'not_authorized']);
const UNCONFIRMED = {
  code: 'swap_failed',
  message: 'I could not confirm whether the swap landed.',
  retryable: true,
  nextAction: 'Check your wallet history before trying again.',
};

function spoken(envelope) {
  return [envelope.message, envelope.nextAction].filter(Boolean).join(' ');
}

export function useSwapSigning({ announce, auth, commit, current, fail, now }) {
  return useCallback(
    async (ready) => {
      const stopWith = (envelope, text) => {
        announce(text, { assertive: true });
        commit(transition(ready, { type: 'FAIL', now: now(), error: envelope }));
      };
      if (ready.quote.readOnly) return stopWith(NOT_CONNECTED, READ_ONLY_END);
      const connected = auth.connected;
      const sessionWallet = auth.session?.wallet;
      if (
        !connected ||
        connected.address !== sessionWallet ||
        !canSignTransactions(connected.wallet) ||
        !ready.quote.transaction
      ) {
        return stopWith(NOT_CONNECTED, spoken(NOT_CONNECTED));
      }
      const signing = commit(transition(ready, { type: 'SIGN', now: now() }));
      announce(SIGNING_NOW);
      let signed;
      try {
        signed = await signTransaction(
          connected.wallet,
          connected.account,
          base64ToBytes(ready.quote.transaction),
        );
      } catch {
        announce(spoken(REJECTED), { assertive: true });
        return commit(transition(signing, { type: 'FAIL', now: now(), error: REJECTED }));
      }
      const submitted = commit(transition(signing, { type: 'SUBMITTED', now: now() }));
      announce(SUBMITTED);
      try {
        const result = await earshotApi.swapExecute({
          requestId: ready.quote.requestId,
          signedTransaction: bytesToBase64(signed),
        });
        if (!current(submitted.id)) return;
        commit(transition(submitted, { type: 'DONE', now: now(), result }));
        announce(buildResult(ready.quote, result), { assertive: true });
      } catch (err) {
        if (KNOWN_RESULT_CODES.has(err?.envelope?.code)) return fail(submitted.id, err);
        announce(spoken(UNCONFIRMED), { assertive: true });
        if (current(submitted.id)) {
          commit(transition(submitted, { type: 'FAIL', now: now(), error: UNCONFIRMED }));
        }
      }
    },
    [announce, auth, commit, current, fail, now],
  );
}
