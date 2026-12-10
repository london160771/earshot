import { isSolanaAddress } from '../core/address.js';
import { EarshotError } from '../errors.js';

export const ORDER_MINIMUM_USD = 10;
export const ORDER_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_PRICE_USD = 1e9;

export function mintFrom(value) {
  if (!isSolanaAddress(value)) throw new EarshotError('unknown_token');
  return value;
}

export function triggerPriceFrom(value) {
  const price = Number(value);
  if (typeof value !== 'number' || !Number.isFinite(price) || price <= 0 || price > MAX_PRICE_USD) {
    throw new EarshotError('command_not_understood', {
      message: 'That trigger price is not valid.',
      nextAction: 'Say the price again.',
    });
  }
  return price;
}

export function requirePrice(price, symbol, purpose) {
  if (price?.priceUsd > 0) return price.priceUsd;
  throw new EarshotError('price_unavailable', {
    message: `Price unavailable for ${symbol ?? 'that token'}, so I can't ${purpose}.`,
  });
}

export function assertMinimum(valueUsd) {
  if (valueUsd >= ORDER_MINIMUM_USD) return;
  throw new EarshotError('order_below_minimum', {
    message: `That order is worth about $${valueUsd.toFixed(2)}. Jupiter's minimum is $${ORDER_MINIMUM_USD}.`,
  });
}

export function triggerCondition(triggerPriceUsd, currentPriceUsd) {
  if (triggerPriceUsd === currentPriceUsd) {
    throw new EarshotError('command_not_understood', {
      message: 'That is the current price.',
      nextAction: 'Say a price above or below it.',
    });
  }
  return triggerPriceUsd > currentPriceUsd ? 'above' : 'below';
}

export function summarizeOrder(order, metadata) {
  const meta = (mint) => metadata[mint] ?? {};
  return {
    id: order.id,
    state: order.orderState,
    inputMint: order.inputMint,
    outputMint: order.outputMint,
    triggerMint: order.triggerMint,
    inputSymbol: meta(order.inputMint).symbol ?? null,
    outputSymbol: meta(order.outputMint).symbol ?? null,
    triggerSymbol: meta(order.triggerMint).symbol ?? null,
    inputDecimals: meta(order.inputMint).decimals ?? null,
    outputDecimals: meta(order.outputMint).decimals ?? null,
    amountIn: order.initialInputAmount ?? null,
    amountOut: order.outputAmount ?? null,
    triggerPriceUsd: order.triggerPriceUsd ?? null,
    triggerCondition: order.triggerCondition ?? null,
    createdAt: order.createdAt ?? null,
  };
}
