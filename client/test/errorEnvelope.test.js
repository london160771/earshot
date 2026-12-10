import { describe, expect, it } from 'vitest';
import { spokenError, toErrorEnvelope } from '../src/core/errorEnvelope.js';

describe('client error envelope', () => {
  it('keeps a valid envelope and drops extra fields', () => {
    const body = {
      code: 'rate_limited',
      message: 'Too many requests.',
      retryable: true,
      nextAction: 'Wait a few seconds.',
      stack: 'x',
    };
    expect(toErrorEnvelope(body)).toEqual({
      code: 'rate_limited',
      message: 'Too many requests.',
      retryable: true,
      nextAction: 'Wait a few seconds.',
    });
  });

  it.each([
    null,
    undefined,
    'oops',
    { code: 'x' },
    { code: 1, message: '', retryable: true, nextAction: '' },
  ])('fails closed on a malformed body: %j', (body) => {
    expect(toErrorEnvelope(body).code).toBe('provider_unavailable');
  });

  it('speaks message and next action', () => {
    expect(spokenError({ message: 'Too many requests.', nextAction: 'Wait a few seconds.' })).toBe(
      'Too many requests. Wait a few seconds.',
    );
    expect(spokenError({ message: 'That is not your data.', nextAction: '' })).toBe(
      'That is not your data.',
    );
  });
});
