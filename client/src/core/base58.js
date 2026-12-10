const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const BASE = 58n;
const BYTE = 256n;
const INDEX = new Map([...ALPHABET].map((c, i) => [c, BigInt(i)]));

export function decodeBase58(text) {
  if (typeof text !== 'string' || text.length === 0) return null;
  let value = 0n;
  for (const char of text) {
    const digit = INDEX.get(char);
    if (digit === undefined) return null;
    value = value * BASE + digit;
  }
  const bytes = [];
  while (value > 0n) {
    bytes.unshift(Number(value % BYTE));
    value /= BYTE;
  }
  const leadingZeros = text.match(/^1*/)[0].length;
  return Uint8Array.from([...new Array(leadingZeros).fill(0), ...bytes]);
}

export function encodeBase58(bytes) {
  let value = 0n;
  for (const byte of bytes) value = value * BYTE + BigInt(byte);
  let out = '';
  while (value > 0n) {
    out = ALPHABET[Number(value % BASE)] + out;
    value /= BASE;
  }
  let leadingZeros = 0;
  while (leadingZeros < bytes.length && bytes[leadingZeros] === 0) leadingZeros += 1;
  return '1'.repeat(leadingZeros) + out;
}

const PUBLIC_KEY_BYTES = 32;

export function isSolanaAddress(text) {
  const trimmed = typeof text === 'string' ? text.trim() : '';
  return (
    trimmed.length >= 32 &&
    trimmed.length <= 44 &&
    decodeBase58(trimmed)?.length === PUBLIC_KEY_BYTES
  );
}
