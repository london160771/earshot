import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App.jsx';
import { installFakeApi } from './fakeApi.js';

const PASTED = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const SIGNED_IN = 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm';

function walletBody(overrides = {}) {
  return {
    address: PASTED,
    isDemo: false,
    asOf: '2026-12-10T12:00:00.000Z',
    pricing: 'ok',
    totalUsd: 150,
    pricedCount: 1,
    priceSource: 'CoinGecko',
    holdings: [
      {
        mint: 'So11111111111111111111111111111111111111112',
        native: true,
        symbol: 'SOL',
        name: 'Solana',
        amount: '2500000000',
        decimals: 9,
        uiAmount: '2.5',
        priceUsd: 60,
        change24hPct: -1.5,
        priceAgeSeconds: 5,
        valueUsd: 150,
      },
      {
        mint: 'KimchiMint1111',
        native: false,
        symbol: 'KIMCHI',
        name: 'Kimchi',
        amount: '7024',
        decimals: 2,
        uiAmount: '70.24',
        priceUsd: null,
        change24hPct: null,
        priceAgeSeconds: null,
        valueUsd: null,
      },
    ],
    ...overrides,
  };
}

const settle = () => act(() => new Promise((r) => setTimeout(r, 80)));
const spoken = () => screen.getByTestId('live-polite').textContent;

function renderAt(path) {
  window.history.replaceState(null, '', path);
  return render(<App />);
}

describe('Try it mode (FR-TRY-001/002)', () => {
  it('W hears the demo wallet with attribution, read-only banner and a holdings table', async () => {
    const api = installFakeApi({
      'GET /v1/wallet/demo': () => [200, walletBody({ isDemo: true })],
    });
    const user = userEvent.setup();
    renderAt('/try');
    await settle();
    await user.keyboard('w');
    await settle();
    expect(spoken()).toBe(
      'This is the demo wallet. This wallet holds 2 tokens, worth about $150.00 in total. ' +
        'Largest: SOL $150.00. Biggest move today: SOL down 1.5 percent. ' +
        'Price unavailable for KIMCHI. Prices from CoinGecko.',
    );
    expect(screen.getByRole('table', { name: /demo wallet/ })).toBeTruthy();
    expect(screen.getByRole('cell', { name: 'Price unavailable' })).toBeTruthy();
    expect(screen.getByText('TRY IT · READ-ONLY')).toBeTruthy();
    expect(api.calls.some((c) => c.path === '/v1/wallet/demo')).toBe(true);
  });

  it('says Prices from CoinGecko only once per session', async () => {
    installFakeApi({ 'GET /v1/wallet/demo': () => [200, walletBody({ isDemo: true })] });
    const user = userEvent.setup();
    renderAt('/try');
    await user.keyboard('w');
    await settle();
    await user.keyboard('w');
    await settle();
    expect(spoken()).not.toContain('Prices from CoinGecko');
  });

  it('rejects an invalid pasted address without calling the server', async () => {
    const api = installFakeApi();
    const user = userEvent.setup();
    renderAt('/try');
    await user.type(screen.getByLabelText('Any Solana wallet address'), 'hello');
    await user.click(screen.getByRole('button', { name: 'Listen to this wallet' }));
    await settle();
    expect(screen.getByTestId('live-assertive').textContent).toContain(
      'not a Solana wallet address',
    );
    expect(screen.getByLabelText('Any Solana wallet address').getAttribute('aria-invalid')).toBe(
      'true',
    );
    expect(api.calls.filter((c) => c.path.startsWith('/v1/wallet'))).toEqual([]);
  });

  it('hears a pasted address, never stores it, and offers Back to demo wallet', async () => {
    const api = installFakeApi({ [`GET /v1/wallet/${PASTED}`]: () => [200, walletBody()] });
    const user = userEvent.setup();
    renderAt('/try');
    await user.type(screen.getByLabelText('Any Solana wallet address'), PASTED);
    await user.click(screen.getByRole('button', { name: 'Listen to this wallet' }));
    await settle();
    expect(spoken()).toContain('This wallet holds 2 tokens');
    expect(api.calls.some((c) => c.path === `/v1/wallet/${PASTED}` && c.method === 'GET')).toBe(
      true,
    );
    expect(api.calls.some((c) => c.method !== 'GET')).toBe(false);
    expect(JSON.stringify({ ...window.localStorage })).not.toContain(PASTED);
    expect(screen.getByRole('button', { name: 'Back to demo wallet' })).toBeTruthy();
  });

  it('announces a server error as one plain sentence', async () => {
    installFakeApi({
      'GET /v1/wallet/demo': () => [
        503,
        {
          code: 'rpc_unavailable',
          message: 'Solana is not answering right now.',
          retryable: true,
          nextAction: 'Try again in a moment.',
        },
      ],
    });
    const user = userEvent.setup();
    renderAt('/try');
    await user.keyboard('w');
    await settle();
    expect(screen.getByTestId('live-assertive').textContent).toBe(
      'Solana is not answering right now. Try again in a moment.',
    );
  });

  it('has no serious axe issues with the holdings table shown', async () => {
    installFakeApi({ 'GET /v1/wallet/demo': () => [200, walletBody({ isDemo: true })] });
    const user = userEvent.setup();
    renderAt('/try');
    await user.keyboard('w');
    await settle();
    const result = await axe.run(document.body, {
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(
      result.violations.filter((v) => ['critical', 'serious'].includes(v.impact)).map((v) => v.id),
    ).toEqual([]);
  });
});

describe('Listen screen', () => {
  it('asks the visitor to sign in or try it when there is no wallet', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await settle();
    await user.keyboard('w');
    await settle();
    expect(spoken()).toContain('Press K to sign in with your wallet');
  });

  it('K explains when no Solana wallet is installed', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.keyboard('k');
    await settle();
    expect(spoken()).toContain('No Solana wallet found in this browser');
  });

  it('a signed-in user hears their own wallet and gets their saved speech mode', async () => {
    const api = installFakeApi({
      'GET /v1/me/profile': () => [
        200,
        { wallet: SIGNED_IN, speechMode: 'screen-reader', voiceRate: 1, alertThresholdPct: 3 },
      ],
      [`GET /v1/wallet/${SIGNED_IN}`]: () => [200, walletBody({ address: SIGNED_IN })],
    });
    const user = userEvent.setup();
    renderAt('/');
    await settle();
    expect(screen.getByText(/Signed in as/)).toBeTruthy();
    await user.keyboard('w');
    await settle();
    expect(spoken()).toContain('This wallet holds 2 tokens');
    expect(api.calls.some((c) => c.path === `/v1/wallet/${SIGNED_IN}`)).toBe(true);
  });

  it('saves a speech mode change to the signed-in profile', async () => {
    const api = installFakeApi({
      'GET /v1/me/profile': () => [
        200,
        { wallet: SIGNED_IN, speechMode: 'screen-reader', voiceRate: 1, alertThresholdPct: 3 },
      ],
      'PUT /v1/me/profile': () => [
        200,
        { wallet: SIGNED_IN, speechMode: 'voice', voiceRate: 1, alertThresholdPct: 3 },
      ],
    });
    const user = userEvent.setup();
    renderAt('/settings');
    await settle();
    await user.click(screen.getByRole('radio', { name: 'Built-in voice mode' }));
    await settle();
    expect(api.calls.find((c) => c.method === 'PUT')?.body).toEqual({ speechMode: 'voice' });
  });
});
