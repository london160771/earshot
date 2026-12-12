import { useCallback, useMemo, useRef, useState } from 'react';
import { ApiError } from '../../api/earshotApi.js';
import { spokenError } from '../../core/errorEnvelope.js';
import { describeChoices } from '../../core/tokens.js';
import {
  EXPIRED_REQUOTE,
  PRICE_MOVED,
  confirmPrompt,
  freshPriceText,
} from '../../core/trade/readBack.js';
import { freshQuoteMatches } from '../../core/trade/refresh.js';
import {
  TRADE_STATES,
  createTrade,
  isActive,
  isAwaitingConfirm,
  readyToSign,
  transition,
} from '../../core/trade/stateMachine.js';
import { cancelOrderKind, orderKind } from './orderKinds.js';
import { useSubmitTrade } from './submitTrade.js';
import { swapKind } from './swapKind.js';

const KINDS = Object.freeze({ swap: swapKind, order: orderKind, cancelOrder: cancelOrderKind });
const CHOOSE_ENDING = 'Say choose and a number, or say cancel.';
const BUSY = 'Something is already waiting for your confirmation. Confirm it or cancel it first.';
const NEED_SIGN_IN =
  'Sign in with your wallet to trade. Press K. Or open Try it to hear a read-only swap quote.';
const NEED_REAL_WALLET =
  'Limit orders need your own signed-in wallet. Leave Try it, then press K to sign in.';
const CANCELLED = 'Cancelled. Nothing was sent.';
const IN_WALLET = 'This is already with your wallet. Reject it there to stop it.';

function inWallet(t) {
  return t.state === TRADE_STATES.SIGNING || t.state === TRADE_STATES.SUBMITTED;
}

export function useTrade({ announce, target, readOnly, auth, now = Date.now }) {
  const tradeRef = useRef(null);
  const refreshingRef = useRef(null);
  const [trade, setTrade] = useState(null);
  const [choice, setChoice] = useState(null);
  const ctx = useMemo(
    () => ({ target, readOnly, auth, announce }),
    [target, readOnly, auth, announce],
  );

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
      const envelope = err instanceof ApiError ? err.envelope : null;
      announce(envelope ? spokenError(envelope) : 'Something went wrong. Nothing was sent.', {
        assertive: true,
      });
      const t = current(id);
      if (t) commit(transition(t, { type: 'FAIL', now: now(), error: envelope }));
    },
    [announce, commit, current, now],
  );

  const requestQuote = useCallback(
    async (id, resolved) => {
      const t0 = current(id);
      if (!t0) return;
      const kind = KINDS[t0.kind];
      try {
        const quote = await kind.quote(resolved, ctx);
        const t = current(id);
        if (!t) return;
        const quoted = transition({ ...t, resolved }, { type: 'QUOTED', quote, now: now() });
        announce(kind.readBack(quote));
        commit(transition(quoted, { type: 'READ_BACK', now: now() }));
      } catch (err) {
        fail(id, err);
      }
    },
    [ctx, current, announce, commit, fail, now],
  );

  const submit = useSubmitTrade({ announce, ctx, kinds: KINDS, commit, current, fail, now });

  const refreshAndSubmit = useCallback(
    async (ready) => {
      const kind = KINDS[ready.kind];
      if (!kind.refreshBeforeSign || ready.quote.readOnly) return submit(ready);
      if (refreshingRef.current === ready.id) return;
      refreshingRef.current = ready.id;
      try {
        const fresh = await kind.quote(ready.resolved, ctx);
        const t = current(ready.id);
        if (!t) return;
        if (!freshQuoteMatches(t.quote, fresh)) {
          const moved = transition(t, { type: 'PRICE_MOVED', quote: fresh, now: now() });
          announce(`${PRICE_MOVED} ${kind.readBack(fresh)}`);
          return commit(transition(moved, { type: 'READ_BACK', now: now() }));
        }
        announce(freshPriceText(fresh));
        submit(commit(transition(t, { type: 'REFRESHED', quote: fresh, now: now() })));
      } catch (err) {
        fail(ready.id, err);
      } finally {
        refreshingRef.current = null;
      }
    },
    [ctx, current, announce, commit, submit, fail, now],
  );

  const start = useCallback(
    async (kindName, slots) => {
      const kind = KINDS[kindName];
      if (isActive(tradeRef.current)) return announce(BUSY);
      if (kind.needsSession && readOnly) return announce(NEED_REAL_WALLET);
      if (!target) return announce(NEED_SIGN_IN);
      setChoice(null);
      const started = commit({
        ...createTrade(slots, now(), { confirmWindowMs: kind.confirmWindowMs }),
        id: now(),
        kind: kindName,
      });
      announce(kind.startText);
      try {
        const result = await kind.prepare(slots, ctx);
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
    [readOnly, target, ctx, announce, commit, current, requestQuote, fail, now],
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
      const kind = KINDS[tradeRef.current.kind];
      requestQuote(choice.id, kind.choose(choice.partial, picked));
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
    const prompt = confirmPrompt(next.outcome, next.quote);
    if (prompt) announce(prompt);
    else if (next.outcome === 'ready' && KINDS[next.kind].refreshBeforeSign) refreshAndSubmit(next);
    else if (readyToSign(next, now())) submit(next);
    return true;
  }, [announce, commit, requestQuote, submit, refreshAndSubmit, now]);

  const cancel = useCallback(() => {
    const t = tradeRef.current;
    if (!isActive(t)) return false;
    if (inWallet(t)) {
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
    if (isActive(t) && !inWallet(t)) commit(transition(t, { type: 'CANCEL', now: now() }));
  }, [commit, now]);

  const done = trade?.state === TRADE_STATES.DONE;
  const resultText = done ? KINDS[trade.kind].resultText(trade.quote, trade.result) : null;
  const resultLink = done ? KINDS[trade.kind].resultLink(trade.result) : null;
  const readBackText = trade?.quote ? KINDS[trade.kind].readBack(trade.quote) : null;

  return useMemo(
    () => ({
      trade,
      choice,
      resultText,
      resultLink,
      readBackText,
      awaitingConfirm: isAwaitingConfirm(trade),
      start,
      choose,
      confirm,
      cancel,
      abandon,
    }),
    [trade, choice, resultText, resultLink, readBackText, start, choose, confirm, cancel, abandon],
  );
}
