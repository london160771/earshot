import { EarshotError } from '../errors.js';
import { decodeBase58 } from './base58.js';

const PUBLIC_KEY_BYTES = 32;
const MIN_LENGTH = 32;
const MAX_LENGTH = 44;

export function isSolanaAddress(text) {
  if (typeof text !== 'string' || text.length < MIN_LENGTH || text.length > MAX_LENGTH)
    return false;
  return decodeBase58(text)?.length === PUBLIC_KEY_BYTES;
}

export function assertSolanaAddress(text) {
  if (!isSolanaAddress(text)) throw new EarshotError('invalid_address');
  return text;
}
