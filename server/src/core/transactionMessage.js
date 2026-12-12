const SIGNATURE_BYTES = 64;
const SHORTVEC_CONTINUE = 0x80;
const SHORTVEC_VALUE = 0x7f;
const SHORTVEC_SHIFT = 7;
const SHORTVEC_MAX_BYTES = 3;
const VERSION_FLAG = 0x80;
const HEADER_BYTES = 3;
const KEY_BYTES = 32;
const BLOCKHASH_BYTES = 32;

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

function messageParts(message) {
  const versioned = (message[0] & VERSION_FLAG) !== 0;
  const headerStart = versioned ? 1 : 0;
  const keysAt = headerStart + HEADER_BYTES;
  const keyCount = readShortVec(message.subarray(keysAt));
  if (!keyCount) return null;
  const keysEnd = keysAt + keyCount.length + keyCount.value * KEY_BYTES;
  const blockhashEnd = keysEnd + BLOCKHASH_BYTES;
  if (blockhashEnd > message.length) return null;
  return {
    accounts: message.subarray(0, keysEnd),
    blockhash: message.subarray(keysEnd, blockhashEnd),
    instructions: message.subarray(blockhashEnd),
  };
}

export function changedPart(unsignedBase64, signedBase64) {
  const expected = transactionMessage(unsignedBase64);
  const actual = transactionMessage(signedBase64);
  if (!expected || !actual) return 'transaction';
  const a = messageParts(expected);
  const b = messageParts(actual);
  if (!a || !b) return 'transaction';
  if (!a.accounts.equals(b.accounts)) return 'accounts';
  if (!a.blockhash.equals(b.blockhash)) return 'blockhash';
  if (!a.instructions.equals(b.instructions)) return 'instructions';
  return null;
}
