import { generateKeyPairSync, sign, verify } from 'node:crypto';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getWallets } from '@wallet-standard/app';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../src/App.jsx';
import { decodeBase58, encodeBase58 } from '../src/core/base58.js';
import { installFakeApi } from './fakeApi.js';

const ICON = 'data:image/svg+xml;base64,PHN2Zy8+';

function createFakeWallet({
  rejectSigning = false,
  failSigning = null,
  arraySignature = false,
} = {}) {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const raw = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32);
  const account = {
    address: encodeBase58(raw),
    publicKey: Uint8Array.from(raw),
    chains: ['solana:mainnet'],
    features: ['solana:signMessage'],
  };
  const wallet = {
    version: '1.0.0',
    name: 'Test Wallet',
    icon: ICON,
    chains: ['solana:mainnet'],
    accounts: [account],
    features: {
      'standard:connect': { version: '1.0.0', connect: async () => ({ accounts: [account] }) },
      'standard:events': { version: '1.0.0', on: () => () => {} },
      'solana:signMessage': {
        version: '1.0.0',
        signMessage: async ({ message }) => {
          if (rejectSigning) throw new Error('User rejected the request.');
          if (failSigning) throw new Error(failSigning);
          const signature = sign(null, Buffer.from(message), privateKey);
          return [
            {
              signedMessage: message,
              signature: arraySignature ? [...signature] : Uint8Array.from(signature),
            },
          ];
        },
      },
    },
  };
  return { wallet, account, publicKey };
}

const unregisters = [];

function registerWallet(wallet) {
  unregisters.push(getWallets().register(wallet));
}

afterEach(() => {
  while (unregisters.length) unregisters.pop()();
});

const settle = () => act(() => new Promise((r) => setTimeout(r, 80)));

describe('Sign in with Solana (client)', () => {
  it('connects, signs the exact challenge text and sends a base58 signature', async () => {
    const fake = createFakeWallet();
    const MESSAGE = 'Earshot wants you to sign in with your Solana account:\nX\n\nNonce: abc';
    let signedIn = false;
    const api = installFakeApi({
      'POST /v1/auth/challenge': () => [
        200,
        { nonce: 'abc', message: MESSAGE, expiresAt: '2030-01-01T00:00:00Z' },
      ],
      'POST /v1/auth/verify': () => {
        signedIn = true;
        return [200, { wallet: fake.account.address }];
      },
      'GET /v1/me/profile': () =>
        signedIn
          ? [
              200,
              {
                wallet: fake.account.address,
                speechMode: 'voice',
                voiceRate: 1,
                alertThresholdPct: 3,
              },
            ]
          : [401, { code: 'not_signed_in', message: 'x', retryable: false, nextAction: '' }],
    });
    registerWallet(fake.wallet);
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/settings');
    render(<App />);
    await settle();
    await user.keyboard('k');
    await settle();

    const verifyCall = api.calls.find((c) => c.path === '/v1/auth/verify');
    expect(verifyCall.body.wallet).toBe(fake.account.address);
    expect(verifyCall.body.nonce).toBe('abc');
    const signature = decodeBase58(verifyCall.body.signature);
    expect(verify(null, Buffer.from(MESSAGE, 'utf8'), fake.publicKey, signature)).toBe(true);
    expect(screen.getByText(/Signed in as/)).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Built-in voice mode' }).checked).toBe(true);
  });

  it('announces a rejected signature and stays signed out', async () => {
    const fake = createFakeWallet({ rejectSigning: true });
    installFakeApi({
      'POST /v1/auth/challenge': () => [
        200,
        { nonce: 'n', message: 'm', expiresAt: '2030-01-01T00:00:00Z' },
      ],
    });
    registerWallet(fake.wallet);
    const user = userEvent.setup();
    render(<App />);
    await settle();
    await user.click(screen.getByRole('button', { name: /Sign in with your wallet/ }));
    await settle();
    expect(screen.getByTestId('live-assertive').textContent).toBe(
      'Sign-in was cancelled in your wallet. Nothing was signed.',
    );
    expect(screen.queryByText(/Signed in as/)).toBeNull();
    expect(
      screen.getAllByText('Sign-in was cancelled in your wallet. Nothing was signed.', {
        selector: 'p.account-status',
      }).length,
    ).toBeGreaterThan(0);
  });

  it('shows a wallet failure on screen instead of calling it a cancel', async () => {
    const fake = createFakeWallet({ failSigning: 'Wallet is locked' });
    installFakeApi({
      'POST /v1/auth/challenge': () => [
        200,
        { nonce: 'n', message: 'm', expiresAt: '2030-01-01T00:00:00Z' },
      ],
    });
    registerWallet(fake.wallet);
    const user = userEvent.setup();
    render(<App />);
    await settle();
    await user.click(screen.getByRole('button', { name: /Sign in with your wallet/ }));
    await settle();
    const text = 'Sign-in failed in your wallet. The wallet said: Wallet is locked';
    expect(screen.getByTestId('live-assertive').textContent).toBe(text);
    expect(screen.getAllByText(text, { selector: 'p.account-status' }).length).toBeGreaterThan(0);
  });

  it('accepts a wallet that returns the signature as a plain array', async () => {
    const fake = createFakeWallet({ arraySignature: true });
    const MESSAGE = 'Earshot sign-in\nNonce: arr';
    let signedIn = false;
    const api = installFakeApi({
      'POST /v1/auth/challenge': () => [
        200,
        { nonce: 'arr', message: MESSAGE, expiresAt: '2030-01-01T00:00:00Z' },
      ],
      'POST /v1/auth/verify': () => {
        signedIn = true;
        return [200, { wallet: fake.account.address }];
      },
      'GET /v1/me/profile': () =>
        signedIn
          ? [
              200,
              {
                wallet: fake.account.address,
                speechMode: 'voice',
                voiceRate: 1,
                alertThresholdPct: 3,
              },
            ]
          : [401, { code: 'not_signed_in', message: 'x', retryable: false, nextAction: '' }],
    });
    registerWallet(fake.wallet);
    const user = userEvent.setup();
    render(<App />);
    await settle();
    await user.click(screen.getByRole('button', { name: /Sign in with your wallet/ }));
    await settle();
    const verifyCall = api.calls.find((c) => c.path === '/v1/auth/verify');
    const signature = decodeBase58(verifyCall.body.signature);
    expect(verify(null, Buffer.from(MESSAGE, 'utf8'), fake.publicKey, signature)).toBe(true);
    expect(screen.getByText(/Signed in as/)).toBeTruthy();
  });
});
