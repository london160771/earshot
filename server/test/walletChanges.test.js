import { describe, expect, it } from 'vitest';
import { encodeBase58 } from '../src/core/base58.js';
import { parseTransaction } from '../src/core/messageParser.js';
import { walletChangeText } from '../src/core/walletChangeText.js';
import {
  COMPUTE_BUDGET_PROGRAM,
  LIGHTHOUSE_PROGRAM,
  walletChange,
} from '../src/core/walletChanges.js';
import {
  BLOCKHASH,
  KEYS,
  TABLE,
  programKey,
  signedBase64,
  v0Message,
} from './helpers/messageBuilder.js';

const QUOTED = signedBase64(v0Message());
const SWAP = { program: 2, accounts: [0, 1, 3], data: [7, 7] };

function withExtraKey(extraKey, instructions) {
  return signedBase64(
    v0Message({ others: [KEYS.jupiter, extraKey], readonlyOthers: 2, instructions }),
  );
}

describe('reading a v0 transaction', () => {
  it('resolves static and lookup-table accounts', () => {
    const parsed = parseTransaction(QUOTED);
    expect(parsed.signers).toEqual([encodeBase58(KEYS.taker), encodeBase58(KEYS.maker)]);
    expect(parsed.blockhash).toBe(encodeBase58(BLOCKHASH));
    expect(parsed.instructions[0].program).toBe(encodeBase58(KEYS.jupiter));
    expect(parsed.instructions[0].accounts[2]).toBe(`${encodeBase58(TABLE)}#4`);
  });

  it('returns null for bytes that are not a transaction', () => {
    expect(parseTransaction('')).toBeNull();
    expect(parseTransaction(signedBase64([128, 1, 2]))).toBeNull();
  });
});

describe('what a wallet may change before signing', () => {
  it('accepts the exact quoted transaction', () => {
    expect(walletChange(QUOTED, QUOTED)).toEqual({ ok: true });
  });

  it('accepts Phantom-style Lighthouse checks added after the swap, with shifted indexes', () => {
    const lighthouse = programKey(LIGHTHOUSE_PROGRAM);
    const signed = withExtraKey(lighthouse, [
      { program: 2, accounts: [0, 1, 4], data: [7, 7] },
      { program: 3, accounts: [0], data: [1, 2, 3] },
    ]);
    expect(walletChange(QUOTED, signed)).toEqual({ ok: true });
  });

  it('accepts a compute budget instruction from the wallet', () => {
    const budget = programKey(COMPUTE_BUDGET_PROGRAM);
    const signed = withExtraKey(budget, [
      { program: 3, accounts: [], data: [2, 0, 0] },
      { program: 2, accounts: [0, 1, 4], data: [7, 7] },
    ]);
    expect(walletChange(QUOTED, signed)).toEqual({ ok: true });
  });

  it('refuses an added step for any other program and names it', () => {
    const stranger = new Array(32).fill(44);
    const signed = withExtraKey(stranger, [
      { program: 2, accounts: [0, 1, 4], data: [7, 7] },
      { program: 3, accounts: [0], data: [9] },
    ]);
    const change = walletChange(QUOTED, signed);
    expect(change).toEqual({ ok: false, reason: 'program', program: encodeBase58(stranger) });
    expect(walletChangeText(change)).toContain(encodeBase58(stranger));
    expect(walletChangeText(change)).toContain('Nothing was sent.');
  });

  it('refuses a changed swap step, a removed step, a new blockhash or new signers', () => {
    const changedData = signedBase64(v0Message({ instructions: [{ ...SWAP, data: [7, 8] }] }));
    expect(walletChange(QUOTED, changedData).ok).toBe(false);
    const changedAccount = signedBase64(
      v0Message({ instructions: [{ ...SWAP, accounts: [1, 0, 3] }] }),
    );
    expect(walletChange(QUOTED, changedAccount).ok).toBe(false);
    const removed = signedBase64(v0Message({ instructions: [] }));
    expect(walletChange(QUOTED, removed)).toEqual({ ok: false, reason: 'instructions' });
    const newBlockhash = signedBase64(v0Message({ blockhash: new Array(32).fill(5) }));
    expect(walletChange(QUOTED, newBlockhash)).toEqual({ ok: false, reason: 'blockhash' });
    const newSigner = signedBase64(v0Message({ signers: [KEYS.taker, new Array(32).fill(6)] }));
    expect(walletChange(QUOTED, newSigner)).toEqual({ ok: false, reason: 'signers' });
    expect(walletChange(QUOTED, 'AAAA')).toEqual({ ok: false, reason: 'unreadable' });
  });
});
