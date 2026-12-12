import { encodeBase58 } from './base58.js';
import { readShortVec, transactionMessage } from './transactionMessage.js';

const VERSION_FLAG = 0x80;
const KEY_BYTES = 32;
const BLOCKHASH_BYTES = 32;

function reader(bytes) {
  let at = 0;
  const need = (n) => {
    if (at + n > bytes.length) throw new Error('short message');
  };
  return {
    done: () => at === bytes.length,
    byte() {
      need(1);
      return bytes[at++];
    },
    length() {
      const vec = readShortVec(bytes.subarray(at));
      if (!vec) throw new Error('bad length');
      at += vec.length;
      return vec.value;
    },
    take(n) {
      need(n);
      const slice = bytes.subarray(at, at + n);
      at += n;
      return slice;
    },
  };
}

function readList(r, readItem) {
  const count = r.length();
  return Array.from({ length: count }, () => readItem());
}

function parse(message) {
  const r = reader(message);
  const versioned = (message[0] & VERSION_FLAG) !== 0;
  if (versioned) r.byte();
  const header = { signers: r.byte(), readonlySigners: r.byte(), readonlyOthers: r.byte() };
  const keys = readList(r, () => encodeBase58(r.take(KEY_BYTES)));
  const blockhash = encodeBase58(r.take(BLOCKHASH_BYTES));
  const instructions = readList(r, () => ({
    program: r.byte(),
    accounts: Array.from(r.take(r.length())),
    data: Buffer.from(r.take(r.length())).toString('base64'),
  }));
  const lookups = versioned
    ? readList(r, () => ({
        table: encodeBase58(r.take(KEY_BYTES)),
        writable: Array.from(r.take(r.length())),
        readonly: Array.from(r.take(r.length())),
      }))
    : [];
  if (!r.done()) throw new Error('trailing bytes');
  return { header, keys, blockhash, instructions, lookups };
}

function loadedAddresses(lookups) {
  const writable = lookups.flatMap((l) => l.writable.map((i) => `${l.table}#${i}`));
  const readonly = lookups.flatMap((l) => l.readonly.map((i) => `${l.table}#${i}`));
  return [...writable, ...readonly];
}

export function parseTransaction(base64) {
  const message = transactionMessage(base64);
  if (!message) return null;
  let parsed;
  try {
    parsed = parse(message);
  } catch {
    return null;
  }
  const addresses = [...parsed.keys, ...loadedAddresses(parsed.lookups)];
  const resolve = (index) => addresses[index] ?? null;
  const instructions = parsed.instructions.map((ix) => ({
    program: resolve(ix.program),
    accounts: ix.accounts.map(resolve),
    data: ix.data,
  }));
  if (instructions.some((ix) => !ix.program || ix.accounts.includes(null))) return null;
  return {
    signers: parsed.keys.slice(0, parsed.header.signers),
    readonlySigners: parsed.header.readonlySigners,
    blockhash: parsed.blockhash,
    instructions,
  };
}
