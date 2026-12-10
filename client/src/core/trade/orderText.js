import { speakAmount, speakPrice, speakUsd, tokenName } from '../summary/speakable.js';
import { formatUnits } from './units.js';

const OPEN_STATES = new Set(['pending', 'open', 'executing']);
const CONFIRM_TAIL =
  'Press Enter or say confirm, twice, to go ahead. Press Escape or say cancel to stop.';
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function amountText(baseUnits, decimals, symbol) {
  const name = tokenName({ symbol, mint: '' });
  if (decimals === null || decimals === undefined || baseUnits === null) return name;
  return `${speakAmount(formatUnits(baseUnits, decimals))} ${name}`;
}

function direction(condition) {
  return condition === 'above' ? 'rises to' : 'falls to';
}

export function openOrders(orders) {
  return orders
    .filter((o) => OPEN_STATES.has(o.state))
    .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
}

export function describeOrder(order) {
  const sell = amountText(order.amountIn, order.inputDecimals, order.inputSymbol);
  const outName = tokenName({ symbol: order.outputSymbol, mint: order.outputMint ?? '' });
  const watched = tokenName({ symbol: order.triggerSymbol, mint: order.triggerMint ?? '' });
  return `swap ${sell} for ${outName} when ${watched} ${direction(order.triggerCondition)} ${speakPrice(order.triggerPriceUsd)}`;
}

export function buildOrdersSummary(orders) {
  const open = openOrders(orders);
  if (open.length === 0) return 'You have no open limit orders.';
  const lines = open.map((o, i) => `${i + 1}: ${describeOrder(o)}.`);
  const count = open.length === 1 ? '1 open limit order' : `${open.length} open limit orders`;
  return `You have ${count}. ${lines.join(' ')}`;
}

export function buildOrderReadBack(draft) {
  const days = Math.round(
    (Date.parse(draft.orderExpiresAt) - Date.parse(draft.quotedAt)) / MS_PER_DAY,
  );
  const sell = `${speakAmount(formatUnits(draft.amountIn, draft.tokenIn.decimals))} ${tokenName(draft.tokenIn)}`;
  const worth =
    draft.inValueUsd === null ? 'value unavailable' : `worth about ${speakUsd(draft.inValueUsd)}`;
  const watched = tokenName(draft.triggerToken);
  return [
    `Limit order: swap ${sell}, ${worth}, for ${tokenName(draft.tokenOut)} when ${watched} ${direction(draft.triggerCondition)} ${speakPrice(draft.triggerPriceUsd)}.`,
    `${watched} is ${speakPrice(draft.currentPriceUsd)} now.`,
    `The order lasts ${days} days. Your ${tokenName(draft.tokenIn)} waits in a Jupiter order vault until it fills or you cancel.`,
    CONFIRM_TAIL,
  ].join(' ');
}

export function buildOrderPlaced() {
  return 'Order placed. Say read my orders to hear it. I will tell you when it fills while Earshot is open.';
}

export function buildCancelReadBack({ order, number }) {
  return `Cancel order ${number}: ${describeOrder(order)}. Unfilled tokens come back to your wallet. ${CONFIRM_TAIL}`;
}

export function buildCancelDone({ number }) {
  return `Order ${number} cancelled. Unfilled tokens are on their way back to your wallet.`;
}

export function buildFillText(order) {
  const got = amountText(order.amountOut, order.outputDecimals, order.outputSymbol);
  const gave = amountText(order.amountIn, order.inputDecimals, order.inputSymbol);
  return `Limit order filled: ${gave} swapped for ${got}.`;
}
