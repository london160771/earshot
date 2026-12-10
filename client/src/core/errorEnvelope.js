const FALLBACK = Object.freeze({
  code: 'provider_unavailable',
  message: 'Earshot could not reach its server.',
  retryable: true,
  nextAction: 'Try again in a moment.',
});

export function toErrorEnvelope(body) {
  const valid =
    body &&
    typeof body.code === 'string' &&
    typeof body.message === 'string' &&
    typeof body.retryable === 'boolean' &&
    typeof body.nextAction === 'string';
  if (!valid) return { ...FALLBACK };
  return {
    code: body.code,
    message: body.message,
    retryable: body.retryable,
    nextAction: body.nextAction,
  };
}

export function spokenError(envelope) {
  return envelope.nextAction ? `${envelope.message} ${envelope.nextAction}` : envelope.message;
}
