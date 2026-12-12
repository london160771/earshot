import { needsExtraConfirm } from './assetCheck.js';
import { MIN_CONFIRM_GAP_MS, QUOTE_TTL_MS } from './config.js';

export const TRADE_STATES = Object.freeze({
  IDLE: 'IDLE',
  PARSED: 'PARSED',
  QUOTED: 'QUOTED',
  READ_BACK: 'READ_BACK',
  CONFIRM_1: 'CONFIRM_1',
  CONFIRM_2: 'CONFIRM_2',
  SIGNING: 'SIGNING',
  SUBMITTED: 'SUBMITTED',
  DONE: 'DONE',
  FAILED: 'FAILED',
  CANCELLED: 'CANCELLED',
});

const S = TRADE_STATES;
const CONFIRMABLE = new Set([S.READ_BACK, S.CONFIRM_1, S.CONFIRM_2]);
const CANCELLABLE = new Set([S.PARSED, S.QUOTED, ...CONFIRMABLE]);
const TERMINAL = new Set([S.DONE, S.FAILED, S.CANCELLED]);

export class IllegalTransitionError extends Error {
  constructor(from, type) {
    super(`Illegal trade transition: ${type} from ${from}`);
    this.from = from;
    this.type = type;
  }
}

export function isActive(trade) {
  return Boolean(trade) && !TERMINAL.has(trade.state);
}

export function isAwaitingConfirm(trade) {
  return Boolean(trade) && CONFIRMABLE.has(trade.state);
}

export function quoteAge(trade, now) {
  return trade.quoteReceivedAt === null ? Infinity : now - trade.quoteReceivedAt;
}

export function readyToSign(trade, now) {
  return (
    trade.state === S.CONFIRM_2 &&
    trade.confirmations >= 2 &&
    trade.readBackAt !== null &&
    (!needsExtraConfirm(trade.quote) || trade.impactConfirmed) &&
    quoteAge(trade, now) <= QUOTE_TTL_MS
  );
}

function move(trade, to, now, changes = {}) {
  return {
    ...trade,
    ...changes,
    state: to,
    log: [...trade.log, { from: trade.state, to, at: now }],
  };
}

export function createTrade(request, now, { confirmWindowMs = QUOTE_TTL_MS } = {}) {
  return {
    state: S.PARSED,
    confirmWindowMs,
    request,
    quote: null,
    quoteReceivedAt: null,
    readBackAt: null,
    confirmations: 0,
    impactConfirmed: false,
    lastConfirmAttemptAt: null,
    outcome: null,
    result: null,
    error: null,
    log: [{ from: S.IDLE, to: S.PARSED, at: now }],
  };
}

function confirm(trade, now) {
  if (quoteAge(trade, now) > (trade.confirmWindowMs ?? QUOTE_TTL_MS)) {
    return move(trade, S.QUOTED, now, {
      outcome: 'expired',
      confirmations: 0,
      impactConfirmed: false,
      readBackAt: null,
      lastConfirmAttemptAt: null,
    });
  }
  const last = trade.lastConfirmAttemptAt;
  if (last !== null && now - last < MIN_CONFIRM_GAP_MS) {
    return { ...trade, lastConfirmAttemptAt: now, outcome: 'ignored' };
  }
  const base = { lastConfirmAttemptAt: now };
  if (trade.state === S.READ_BACK) {
    return move(trade, S.CONFIRM_1, now, { ...base, confirmations: 1, outcome: 'again' });
  }
  const needsImpact = needsExtraConfirm(trade.quote);
  if (trade.state === S.CONFIRM_1) {
    return move(trade, S.CONFIRM_2, now, {
      ...base,
      confirmations: 2,
      outcome: needsImpact ? 'impact' : 'ready',
    });
  }
  return {
    ...trade,
    ...base,
    confirmations: trade.confirmations + 1,
    impactConfirmed: needsImpact ? true : trade.impactConfirmed,
    outcome: 'ready',
  };
}

export function transition(trade, event) {
  const { type, now } = event;
  const from = trade.state;
  switch (type) {
    case 'QUOTED':
      if (from !== S.PARSED && from !== S.QUOTED) break;
      return move(trade, S.QUOTED, now, {
        quote: event.quote,
        quoteReceivedAt: now,
        readBackAt: null,
        confirmations: 0,
        impactConfirmed: false,
        lastConfirmAttemptAt: null,
        outcome: null,
      });
    case 'REFRESHED':
      if (from !== S.CONFIRM_2 || !event.quote) break;
      return { ...trade, quote: event.quote, quoteReceivedAt: now };
    case 'PRICE_MOVED':
      if (from !== S.CONFIRM_2 || !event.quote) break;
      return move(trade, S.QUOTED, now, {
        quote: event.quote,
        quoteReceivedAt: now,
        readBackAt: null,
        confirmations: 0,
        impactConfirmed: false,
        lastConfirmAttemptAt: null,
        outcome: 'moved',
      });
    case 'READ_BACK':
      if (from !== S.QUOTED || !trade.quote) break;
      return move(trade, S.READ_BACK, now, { readBackAt: now, outcome: null });
    case 'CONFIRM':
      if (!CONFIRMABLE.has(from)) break;
      return confirm(trade, now);
    case 'SIGN':
      if (!readyToSign(trade, now)) break;
      return move(trade, S.SIGNING, now, { outcome: null });
    case 'SUBMITTED':
      if (from !== S.SIGNING) break;
      return move(trade, S.SUBMITTED, now);
    case 'DONE':
      if (from !== S.SUBMITTED) break;
      return move(trade, S.DONE, now, { result: event.result });
    case 'FAIL':
      if (TERMINAL.has(from)) break;
      return move(trade, S.FAILED, now, { error: event.error });
    case 'CANCEL':
      if (!CANCELLABLE.has(from)) break;
      return move(trade, S.CANCELLED, now);
    default:
      break;
  }
  throw new IllegalTransitionError(from, type);
}
