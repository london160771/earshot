import { describe, expect, it } from 'vitest';
import { isSolanaAddress } from '../src/core/address.js';
import { decodeBase58, encodeBase58 } from '../src/core/base58.js';
import { formatUnits } from '../src/core/units.js';
import { aggregateByMint } from '../src/providers/solana.js';

describe('base58', () => {
  it('round-trips bytes including leading zeros', () => {
    const bytes = Uint8Array.from([0, 0, 1, 2, 255, 128]);
    expect(decodeBase58(encodeBase58(bytes))).toEqual(bytes);
  });

  it('decodes a known address to 32 bytes', () => {
    expect(decodeBase58('So11111111111111111111111111111111111111112')).toHaveLength(32);
  });

  it('rejects characters outside the alphabet', () => {
    expect(decodeBase58('0OIl')).toBeNull();
    expect(decodeBase58('')).toBeNull();
  });
});

describe('Solana address validation', () => {
  it.each([
    'So11111111111111111111111111111111111111112',
    'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
  ])('accepts %s', (address) => expect(isSolanaAddress(address)).toBe(true));

  it.each([
    '',
    'hello',
    '0x1234567890abcdef1234567890abcdef12345678',
    'So1111111111111111111111111111111111111111O',
    null,
    42,
  ])('rejects %j', (value) => expect(isSolanaAddress(value)).toBe(false));
});

describe('formatUnits (INV-1)', () => {
  it.each([
    ['1500000000', 9, '1.5'],
    ['1', 9, '0.000000001'],
    ['0', 6, '0'],
    ['123456789012345678901234567890', 6, '123456789012345678901234.56789'],
    ['42', 0, '42'],
  ])('%s with %i decimals → %s', (amount, decimals, expected) => {
    expect(formatUnits(amount, decimals)).toBe(expected);
  });
});

describe('aggregateByMint', () => {
  it('sums accounts of the same mint as BigInt and drops empties and NFTs', () => {
    const accounts = [
      { mint: 'A', tokenAmount: { amount: '9007199254740993', decimals: 6 }, programId: 'p' },
      { mint: 'A', tokenAmount: { amount: '1', decimals: 6 }, programId: 'p' },
      { mint: 'B', tokenAmount: { amount: '0', decimals: 6 }, programId: 'p' },
      { mint: 'NFT', tokenAmount: { amount: '1', decimals: 0 }, programId: 'p' },
    ];
    expect(aggregateByMint(accounts)).toEqual([
      { mint: 'A', amount: '9007199254740994', decimals: 6, programId: 'p' },
    ]);
  });
});
