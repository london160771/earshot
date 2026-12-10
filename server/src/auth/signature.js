import { createPublicKey, verify } from 'node:crypto';
import { decodeBase58 } from '../core/base58.js';

const ED25519_SPKI_PREFIX = Buffer.from('302a300506032b6570032100', 'hex');
const SIGNATURE_BYTES = 64;

export function verifyWalletSignature({ wallet, message, signature }) {
  const publicKey = decodeBase58(wallet);
  const signatureBytes = decodeBase58(signature);
  if (!publicKey || !signatureBytes || signatureBytes.length !== SIGNATURE_BYTES) return false;
  try {
    const key = createPublicKey({
      key: Buffer.concat([ED25519_SPKI_PREFIX, publicKey]),
      format: 'der',
      type: 'spki',
    });
    return verify(null, Buffer.from(message, 'utf8'), key, signatureBytes);
  } catch {
    return false;
  }
}
