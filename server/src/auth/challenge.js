import { randomBytes } from 'node:crypto';

export const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const NONCE_BYTES = 16;

export function createNonce() {
  return randomBytes(NONCE_BYTES).toString('hex');
}

export function buildChallengeMessage({ wallet, nonce, expiresAt }) {
  return [
    'Earshot wants you to sign in with your Solana account:',
    wallet,
    '',
    'Sign in to Earshot. This is not a transaction and costs nothing.',
    '',
    `Nonce: ${nonce}`,
    `Expires: ${expiresAt.toISOString()}`,
  ].join('\n');
}
