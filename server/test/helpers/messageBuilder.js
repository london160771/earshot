import { decodeBase58 } from '../../src/core/base58.js';

const key = (fill) => new Array(32).fill(fill);
const vec = (items) => [items.length, ...items];

export const KEYS = Object.freeze({ taker: key(11), maker: key(12), jupiter: key(13) });
export const TABLE = key(21);
export const BLOCKHASH = key(31);

export function programKey(address) {
  return Array.from(decodeBase58(address));
}

export function v0Message({
  signers = [KEYS.taker, KEYS.maker],
  others = [KEYS.jupiter],
  readonlyOthers = 1,
  blockhash = BLOCKHASH,
  instructions = [{ program: 2, accounts: [0, 1, 3], data: [7, 7] }],
  lookups = [{ table: TABLE, writable: [4], readonly: [] }],
} = {}) {
  const keys = [...signers, ...others];
  return [
    128,
    signers.length,
    0,
    readonlyOthers,
    keys.length,
    ...keys.flat(),
    ...blockhash,
    instructions.length,
    ...instructions.flatMap((ix) => [ix.program, ...vec(ix.accounts), ...vec(ix.data)]),
    lookups.length,
    ...lookups.flatMap((l) => [...l.table, ...vec(l.writable), ...vec(l.readonly)]),
  ];
}

export function signedBase64(message, signers = 2) {
  return Buffer.from([signers, ...new Array(64 * signers).fill(0), ...message]).toString('base64');
}

export const CANCEL_MESSAGE = v0Message({
  signers: [KEYS.taker],
  instructions: [{ program: 1, accounts: [0], data: [4, 4] }],
});
