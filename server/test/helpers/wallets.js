import { generateKeyPairSync, sign } from 'node:crypto';
import { encodeBase58 } from '../../src/core/base58.js';

const RAW_KEY_BYTES = 32;

export function createTestWallet() {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const raw = publicKey.export({ format: 'der', type: 'spki' }).subarray(-RAW_KEY_BYTES);
  return {
    address: encodeBase58(raw),
    signMessage: (message) => encodeBase58(sign(null, Buffer.from(message, 'utf8'), privateKey)),
  };
}
