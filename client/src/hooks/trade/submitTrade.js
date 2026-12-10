import { useCallback } from 'react';
import { transition } from '../../core/trade/stateMachine.js';
import { assertCanSign, signBase64Transaction, spoken } from './walletSigning.js';

const SUBMITTED = 'Signed. Sending to Solana and waiting for confirmation.';
const KNOWN_RESULT_CODES = new Set([
  'swap_failed',
  'quote_expired',
  'not_authorized',
  'order_below_minimum',
  'auth_failed',
]);

export function useSubmitTrade({ announce, ctx, kinds, commit, current, fail, now }) {
  return useCallback(
    async (ready) => {
      const kind = kinds[ready.kind];
      const stop = (envelope, text) => {
        announce(text, { assertive: true });
        commit(transition(ready, { type: 'FAIL', now: now(), error: envelope }));
      };
      if (ready.quote.readOnly) return stop(null, kind.readOnlyEnd);
      let connected;
      try {
        connected = assertCanSign(ctx.auth);
      } catch (err) {
        return stop(err.envelope, spoken(err.envelope));
      }
      const signing = commit(transition(ready, { type: 'SIGN', now: now() }));
      announce(kind.signingText);
      let prepared;
      let signed;
      try {
        prepared = await kind.transaction(ready.quote, ctx);
      } catch (err) {
        return fail(signing.id, err);
      }
      try {
        signed = await signBase64Transaction(connected, prepared.transaction);
      } catch (err) {
        if (!kind.rejectedAfterPrepare) return fail(signing.id, err);
        announce(spoken(kind.rejectedAfterPrepare), { assertive: true });
        return commit(
          transition(signing, { type: 'FAIL', now: now(), error: kind.rejectedAfterPrepare }),
        );
      }
      const submitted = commit(transition(signing, { type: 'SUBMITTED', now: now() }));
      announce(SUBMITTED);
      try {
        const result = await kind.send(ready.quote, signed, prepared);
        if (!current(submitted.id)) return;
        commit(transition(submitted, { type: 'DONE', now: now(), result }));
        announce(kind.resultText(ready.quote, result), { assertive: true });
      } catch (err) {
        if (KNOWN_RESULT_CODES.has(err?.envelope?.code)) return fail(submitted.id, err);
        announce(spoken(kind.unconfirmed), { assertive: true });
        if (current(submitted.id)) {
          commit(transition(submitted, { type: 'FAIL', now: now(), error: kind.unconfirmed }));
        }
      }
    },
    [announce, ctx, kinds, commit, current, fail, now],
  );
}
