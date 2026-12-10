import { useCallback, useMemo, useRef, useState } from 'react';
import { ApiError, earshotApi } from '../api/earshotApi.js';
import { spokenError } from '../core/errorEnvelope.js';
import { describeChoices } from '../core/tokens.js';
import {
  buildReadBack,
  buildResult,
  confirmPrompt,
  EXPIRED_REQUOTE,
} from '../core/trade/readBack.js';
import {
  createTrade,
  isActive,
  isAwaitingConfirm,
  readyToSign,
  transition,
  TRADE_STATES,
} from '../core/trade/stateMachine.js';
import { resolveSwap } from './resolveSwap.js';
import { useSwapSigning } from './useSwapSigning.js';

const CHOOSE_ENDING = 'Say choose and a number, or say cancel.';
const BUSY = 'A swap is already waiting. Confirm it or cancel it first.';
const NEED_SIGN_IN =
  'Sign in with your wallet to swap. Press K. Or open Try it to hear a read-only quote.';
const CANCELLED = 'Cancelled. Nothing was sent.';
const IN_WALLET = 'The swap is already in your wallet. Reject it there to stop it.';

function envelopeOf(err) {
  return err instanceof ApiError ? err.envelope : null;
}

export function useSwap({ announce, target, readOnly, auth, now = Date.now }) {
  const tradeRef = useRef(null);
  const [trade, setTrade] = useState(null);
  const [choice, setChoice] = useState(null);

  const commit = useCallback((next) => {
    tradeRef.current = next;
    setTrade(next);
    return next;
  }, []);

  const current = useCallback((id) => {
    const t = tradeRef.current;
    return t && t.id === id && isActive(t) ? t : null;
  }, []);

  const fail = useCallback(
    (id, err) => {
      const t = current(id);
      const envelope = envelopeOf(err);
      announce(envelope ? spokenError(envelope) : 'Something went wrong. Nothing was sent.', {
        assertive: true,
      });
      if (t) commit(transition(t, { type: 'FAIL', now: now(), error: envelope }));
    },
    [announce, commit, current, now],
  );

  const requestQuote = useCallback(
    async (id, resolved) => {
      try {
        const quote = await earshotApi.swapQuote({
          mintIn: resolved.mintIn,
          mintOut: resolved.mintOut,
          amountIn: resolved.amountIn.toString(),
          ...(readOnly ? { address: target } : {}),
        });
        const t = current(id);
        if (!t) return;
        const quoted = transition({ ...t, resolved }, { type: 'QUOTED', quote, now: now() });
        announce(buildReadBack(quote));
        commit(transition(quoted, { type: 'READ_BACK', now: now() }));
      } catch (err) {
        fail(id, err);
      }
    },
    [readOnly, target, current, announce, commit, fail, now],
  );

  const sign = useSwapSigning({ announce, auth, commit, current, fail, now });

  const start = useCallback(
    async (slots) => {
      if (isActive(tradeRef.current)) return announce(BUSY);
      if (!target) return announce(NEED_SIGN_IN);
      setChoice(null);
      const started = commit({ ...createTrade(slots, now()), id: now() });
      announce('Getting a quote.');
      try {
        const wallet = await earshotApi.getWallet(target);
        const result = await resolveSwap(slots, wallet.holdings);
        if (!current(started.id)) return;
        if (result.status === 'ask') {
          announce(result.message);
          return commit(transition(started, { type: 'FAIL', now: now(), error: null }));
        }
        if (result.status === 'choose') {
          setChoice({ id: started.id, partial: result.partial, candidates: result.candidates });
          return announce(describeChoices(result.query, result.candidates, CHOOSE_ENDING));
        }
        await requestQuote(started.id, result.resolved);
      } catch (err) {
        fail(started.id, err);
      }
    },
    [target, announce, commit, current, requestQuote, fail, now],
  );

  const choose = useCallback(
    (index) => {
      if (!choice || !current(choice.id)) return false;
      const picked = choice.candidates[index - 1];
      if (!picked) {
        announce(`Say a number from 1 to ${choice.candidates.length}.`);
        return true;
      }
      setChoice(null);
      requestQuote(choice.id, { ...choice.partial, mintOut: picked.mint });
      return true;
    },
    [choice, current, announce, requestQuote],
  );

  const confirm = useCallback(() => {
    const t = tradeRef.current;
    if (!isAwaitingConfirm(t)) return false;
    const next = commit(transition(t, { type: 'CONFIRM', now: now() }));
    if (next.outcome === 'expired') {
      announce(EXPIRED_REQUOTE);
      requestQuote(next.id, next.resolved);
      return true;
    }
    const prompt = confirmPrompt(next.outcome);
    if (prompt) announce(prompt);
    else if (readyToSign(next, now())) sign(next);
    return true;
  }, [announce, commit, requestQuote, sign, now]);

  const cancel = useCallback(() => {
    const t = tradeRef.current;
    if (!isActive(t)) return false;
    if (t.state === TRADE_STATES.SIGNING || t.state === TRADE_STATES.SUBMITTED) {
      announce(IN_WALLET);
      return true;
    }
    setChoice(null);
    commit(transition(t, { type: 'CANCEL', now: now() }));
    announce(CANCELLED, { assertive: true });
    return true;
  }, [announce, commit, now]);

  const abandon = useCallback(() => {
    const t = tradeRef.current;
    setChoice(null);
    if (!isActive(t) || t.state === TRADE_STATES.SIGNING || t.state === TRADE_STATES.SUBMITTED)
      return;
    commit(transition(t, { type: 'CANCEL', now: now() }));
  }, [commit, now]);

  const resultText =
    trade?.state === TRADE_STATES.DONE ? buildResult(trade.quote, trade.result) : null;

  return useMemo(
    () => ({
      trade,
      choice,
      resultText,
      awaitingConfirm: isAwaitingConfirm(trade),
      start,
      choose,
      confirm,
      cancel,
      abandon,
    }),
    [trade, choice, resultText, start, choose, confirm, cancel, abandon],
  );
}
