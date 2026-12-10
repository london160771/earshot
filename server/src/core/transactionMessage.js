const SIGNATURE_BYTES = 64;
const SHORTVEC_CONTINUE = 0x80;
const SHORTVEC_VALUE = 0x7f;
const SHORTVEC_SHIFT = 7;
const SHORTVEC_MAX_BYTES = 3;

function readShortVec(bytes) {
  let value = 0;
  for (let i = 0; i < SHORTVEC_MAX_BYTES && i < bytes.length; i += 1) {
    value |= (bytes[i] & SHORTVEC_VALUE) << (SHORTVEC_SHIFT * i);
    if ((bytes[i] & SHORTVEC_CONTINUE) === 0) return { value, length: i + 1 };
  }
  return null;
}

export function transactionMessage(base64) {
  if (typeof base64 !== 'string' || base64.length === 0) return null;
  const bytes = Buffer.from(base64, 'base64');
  const count = readShortVec(bytes);
  if (!count || count.value === 0) return null;
  const start = count.length + count.value * SIGNATURE_BYTES;
  if (start >= bytes.length) return null;
  return bytes.subarray(start);
}

export function sameMessage(unsignedBase64, signedBase64) {
  const expected = transactionMessage(unsignedBase64);
  const actual = transactionMessage(signedBase64);
  return Boolean(expected && actual && expected.equals(actual));
}
