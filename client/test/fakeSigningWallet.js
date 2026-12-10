import { vi } from 'vitest';

const ICON = 'data:image/svg+xml;base64,PHN2Zy8+';
export const TEST_ADDRESS = 'GThUX1Atko4tqhN2NaiTazWSeFWMuiUvfFnyJyUghFMJ';
export const SIGNED = Uint8Array.from([1, ...new Array(64).fill(9), 128, 1, 2, 3]);

export function createSigningWallet({ reject = false } = {}) {
  const account = {
    address: TEST_ADDRESS,
    publicKey: new Uint8Array(32),
    chains: ['solana:mainnet'],
    features: ['solana:signMessage', 'solana:signTransaction'],
  };
  const signTransaction = vi.fn(async () => {
    if (reject) throw new Error('User rejected the request.');
    return [{ signedTransaction: SIGNED }];
  });
  const signMessage = vi.fn(async ({ message }) => [
    { signedMessage: message, signature: new Uint8Array(64).fill(7) },
  ]);
  const wallet = {
    version: '1.0.0',
    name: 'Test Wallet',
    icon: ICON,
    chains: ['solana:mainnet'],
    accounts: [account],
    features: {
      'standard:connect': { version: '1.0.0', connect: async () => ({ accounts: [account] }) },
      'standard:events': { version: '1.0.0', on: () => () => {} },
      'solana:signMessage': { version: '1.0.0', signMessage },
      'solana:signTransaction': {
        version: '1.0.0',
        supportedTransactionVersions: ['legacy', 0],
        signTransaction,
      },
    },
  };
  return { wallet, signTransaction, signMessage };
}
