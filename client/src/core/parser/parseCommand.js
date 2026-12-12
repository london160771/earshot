import {
  brief,
  car,
  chart,
  choose,
  compare,
  control,
  limitOrder,
  orders,
  radio,
  rwa,
  swap,
  wallet,
  watch,
  alerts,
} from './intents.js';
import { newPools, question, share, walletQuestion } from './askIntents.js';
import { normalizeCommand } from './normalize.js';

export const CONFIDENCE_THRESHOLD = 0.75;
const MONEY_INTENTS = new Set(['swap.start', 'order.create', 'order.cancel']);
const MATCHERS = [
  control,
  choose,
  car,
  share,
  newPools,
  walletQuestion,
  orders,
  limitOrder,
  swap,
  watch,
  alerts,
  radio,
  brief,
  compare,
  wallet,
  rwa,
  chart,
  question,
];

export function parseCommand(text, { confidence = 1 } = {}) {
  const words = normalizeCommand(text);
  if (words.length === 0) return { status: 'not_understood' };
  for (const match of MATCHERS) {
    const result = match(words);
    if (!result) continue;
    if (MONEY_INTENTS.has(result.intent) && confidence < CONFIDENCE_THRESHOLD) {
      return { status: 'low_confidence', intent: result.intent, heard: String(text).trim() };
    }
    return result;
  }
  return { status: 'not_understood' };
}

function spokenAmount(amount) {
  if (amount.kind === 'usd') return `${amount.value} dollars of`;
  if (amount.kind === 'fraction') return 'half of';
  if (amount.kind === 'all') return 'all of';
  return amount.value;
}

export function lowConfidencePrompt(text) {
  const heard = parseCommand(text);
  const { slots } = heard;
  const token = (slots?.from ?? slots?.to ?? slots?.token ?? '').toUpperCase();
  const what =
    heard.intent === 'order.create'
      ? `${slots.side} ${token} at ${slots.triggerPriceUsd} dollars`
      : slots?.amount
        ? `${spokenAmount(slots.amount)} ${token}`
        : String(text).trim();
  const value = heard.intent === 'order.create' ? 'the price' : 'the amount';
  return `I heard ${what}. I'm not sure. Please say ${value} again.`;
}
