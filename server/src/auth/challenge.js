import { randomBytes } from 'node:crypto';

export const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const NONCE_BYTES = 16;
const SIGN_IN_VERSION = '1';
const SIGN_IN_CHAIN = 'mainnet';
const SIGN_IN_STATEMENT = 'Sign in to Earshot. This is not a transaction and costs nothing.';

export function createNonce() {
  return randomBytes(NONCE_BYTES).toString('hex');
}

export function buildChallengeMessage({ origin, wallet, nonce, issuedAt, expiresAt }) {
  const site = new URL(origin);
  return [
    `${site.host} wants you to sign in with your Solana account:`,
    wallet,
    '',
    SIGN_IN_STATEMENT,
    '',
    `URI: ${site.origin}`,
    `Version: ${SIGN_IN_VERSION}`,
    `Chain ID: ${SIGN_IN_CHAIN}`,
    `Nonce: ${nonce}`,
    `Issued At: ${issuedAt.toISOString()}`,
    `Expiration Time: ${expiresAt.toISOString()}`,
  ].join('\n');
}
