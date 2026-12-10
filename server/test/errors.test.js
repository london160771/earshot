import { describe, expect, it } from 'vitest';
import { ERROR_CATALOG, ERROR_CODES, EarshotError } from '../src/errors.js';

const PRD_ERROR_CODES = [
  'invalid_address',
  'rpc_unavailable',
  'price_unavailable',
  'chart_unavailable',
  'provider_unavailable',
  'command_not_understood',
  'low_confidence',
  'ambiguous_token',
  'unknown_token',
  'insufficient_balance',
  'quote_expired',
  'high_price_impact',
  'user_cancelled',
  'wallet_rejected',
  'wallet_not_connected',
  'swap_failed',
  'order_below_minimum',
  'auth_failed',
  'storage_unavailable',
  'not_signed_in',
  'not_authorized',
  'challenge_expired',
  'provider_busy',
  'rate_limited',
];

describe('error envelope', () => {
  it('covers exactly the PRD §11.2 codes', () => {
    expect([...ERROR_CODES].sort()).toEqual([...PRD_ERROR_CODES].sort());
  });

  it.each(PRD_ERROR_CODES)('%s produces { code, message, retryable, nextAction }', (code) => {
    const envelope = new EarshotError(code).toEnvelope();
    expect(Object.keys(envelope)).toEqual(['code', 'message', 'retryable', 'nextAction']);
    expect(envelope.code).toBe(code);
    expect(envelope.message.length).toBeGreaterThan(0);
    expect(typeof envelope.retryable).toBe('boolean');
    expect(typeof envelope.nextAction).toBe('string');
  });

  it('marks retryable codes as in the PRD', () => {
    const retryable = ERROR_CODES.filter((c) => ERROR_CATALOG[c].retryable).sort();
    expect(retryable).toEqual(
      [
        'auth_failed',
        'challenge_expired',
        'provider_busy',
        'provider_unavailable',
        'quote_expired',
        'rate_limited',
        'rpc_unavailable',
        'storage_unavailable',
        'swap_failed',
      ].sort(),
    );
  });

  it('allows a specific spoken message', () => {
    const err = new EarshotError('insufficient_balance', {
      message: 'You only have 1 SOL. Nothing was sent.',
    });
    expect(err.toEnvelope().message).toBe('You only have 1 SOL. Nothing was sent.');
  });

  it('rejects unknown codes', () => {
    expect(() => new EarshotError('made_up')).toThrow(TypeError);
  });
});
