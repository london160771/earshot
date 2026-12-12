import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { getWallets } from '@wallet-standard/app';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App.jsx';
import {
  detectPlatform,
  MOBILE_WALLET_ADAPTER_NAME,
  walletBrowseLinks,
} from '../src/wallet/mobilePlatform.js';
import { registerMobileWallet } from '../src/wallet/registerMobileWallet.js';
import { registerServiceWorker } from '../src/pwa/registerServiceWorker.js';
import { createSigningWallet, TEST_ADDRESS } from './fakeSigningWallet.js';
import { installFakeApi } from './fakeApi.js';

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile Safari/604.1';
const ANDROID =
  'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36';
const IPAD_DESKTOP_MODE =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15';
const DESKTOP = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36';

const settle = () => act(() => new Promise((r) => setTimeout(r, 80)));
const unregisters = [];

afterEach(() => {
  while (unregisters.length) unregisters.pop()();
  vi.restoreAllMocks();
});

function signedOutApi(extra = {}) {
  let signedIn = false;
  const api = installFakeApi({
    'POST /v1/auth/challenge': () => [
      200,
      { nonce: 'n1', message: 'sign me', expiresAt: '2030-01-01T00:00:00Z' },
    ],
    'POST /v1/auth/verify': () => {
      signedIn = true;
      return [200, { wallet: TEST_ADDRESS }];
    },
    'GET /v1/me/profile': () =>
      signedIn
        ? [200, { wallet: TEST_ADDRESS, speechMode: 'screen-reader', voiceRate: 1 }]
        : [401, { code: 'not_signed_in', message: 'x', retryable: false, nextAction: '' }],
    ...extra,
  });
  return api;
}

describe('mobile platform detection', () => {
  it('tells phones from desktops', () => {
    expect(detectPlatform({ userAgent: IPHONE })).toBe('ios');
    expect(detectPlatform({ userAgent: ANDROID })).toBe('android');
    expect(detectPlatform({ userAgent: IPAD_DESKTOP_MODE, maxTouchPoints: 5 })).toBe('ios');
    expect(detectPlatform({ userAgent: IPAD_DESKTOP_MODE, maxTouchPoints: 0 })).toBe('desktop');
    expect(detectPlatform({ userAgent: DESKTOP })).toBe('desktop');
  });

  it('builds wallet browse links that reopen this exact page', () => {
    const links = walletBrowseLinks('https://earshot.app/trade?x=1', 'https://earshot.app');
    expect(links).toEqual([
      {
        name: 'Phantom',
        href: 'https://phantom.com/ul/browse/https%3A%2F%2Fearshot.app%2Ftrade%3Fx%3D1?ref=https%3A%2F%2Fearshot.app',
      },
      {
        name: 'Solflare',
        href: 'https://solflare.com/ul/v1/browse/https%3A%2F%2Fearshot.app%2Ftrade%3Fx%3D1?ref=https%3A%2F%2Fearshot.app',
      },
      {
        name: 'Backpack',
        href: 'https://backpack.app/ul/v1/browse/https%3A%2F%2Fearshot.app%2Ftrade%3Fx%3D1?ref=https%3A%2F%2Fearshot.app',
      },
    ]);
  });

  it('only registers the phone wallet bridge on Android in a secure page', async () => {
    const win = { isSecureContext: true, location: { origin: 'https://earshot.app' } };
    expect(await registerMobileWallet({ nav: { userAgent: DESKTOP }, win })).toBe(false);
    expect(await registerMobileWallet({ nav: { userAgent: IPHONE }, win })).toBe(false);
    expect(
      await registerMobileWallet({
        nav: { userAgent: ANDROID },
        win: { ...win, isSecureContext: false },
      }),
    ).toBe(false);
  });
});

describe('installable app', () => {
  it('registers the service worker only in production builds', () => {
    const register = vi.fn(async () => ({}));
    const nav = { serviceWorker: { register } };
    registerServiceWorker({ enabled: false, nav });
    window.dispatchEvent(new Event('load'));
    expect(register).not.toHaveBeenCalled();
    registerServiceWorker({ enabled: true, nav });
    window.dispatchEvent(new Event('load'));
    expect(register).toHaveBeenCalledWith('/sw.js');
  });
});

describe('connect wallet on a phone', () => {
  it('offers to open Earshot in a wallet app when the phone browser has no wallet', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE);
    signedOutApi();
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/settings');
    render(<App />);
    await settle();
    await user.click(screen.getByRole('button', { name: /Sign in with your wallet/ }));
    await settle();

    const list = screen.getByRole('list', { name: 'Open Earshot in a wallet app' });
    const phantom = screen.getByRole('link', { name: 'Open in Phantom' });
    expect(list).toBeTruthy();
    expect(phantom.getAttribute('href')).toBe(
      `https://phantom.com/ul/browse/${encodeURIComponent(window.location.href)}?ref=${encodeURIComponent(window.location.origin)}`,
    );
    expect(screen.getByRole('link', { name: 'Open in Solflare' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Open in Backpack' })).toBeTruthy();
    expect(
      screen.getAllByText(/Open Earshot in your wallet app to sign in/).length,
    ).toBeGreaterThan(0);

    const result = await axe.run(document.body, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] },
    });
    expect(result.violations.filter((v) => ['serious', 'critical'].includes(v.impact))).toEqual([]);
  });

  it('keeps the desktop message when a desktop browser has no wallet', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(DESKTOP);
    signedOutApi();
    const user = userEvent.setup();
    render(<App />);
    await settle();
    await user.click(screen.getByRole('button', { name: /Sign in with your wallet/ }));
    await settle();
    expect(screen.queryByRole('link', { name: 'Open in Phantom' })).toBeNull();
    expect(screen.getAllByText(/No Solana wallet found in this browser/).length).toBeGreaterThan(0);
  });

  it('signs in through the phone wallet app with a second tap to sign', async () => {
    const fake = createSigningWallet();
    fake.wallet.name = MOBILE_WALLET_ADAPTER_NAME;
    unregisters.push(getWallets().register(fake.wallet));
    const api = signedOutApi();
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/settings');
    render(<App />);
    await settle();
    await user.click(screen.getByRole('button', { name: /Sign in with your wallet/ }));
    await settle();

    expect(fake.signMessage).not.toHaveBeenCalled();
    expect(screen.getAllByText(/Press Sign the message/).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: 'Sign the message' }));
    await settle();

    expect(fake.signMessage).toHaveBeenCalledTimes(1);
    expect(new TextDecoder().decode(fake.signMessage.mock.calls[0][0].message)).toBe('sign me');
    expect(api.calls.find((c) => c.path === '/v1/auth/verify').body.nonce).toBe('n1');
    expect(screen.getByText(/Signed in as/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Sign the message' })).toBeNull();
  });
});
