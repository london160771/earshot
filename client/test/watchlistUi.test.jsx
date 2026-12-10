import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App.jsx';
import { createFakeAudioContextClass } from './fakeAudio.js';
import { installFakeApi } from './fakeApi.js';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const settle = (ms = 80) => act(() => new Promise((r) => setTimeout(r, ms)));
const spoken = () => screen.getByTestId('live-polite').textContent;
const searchOne = () => [
  200,
  { status: 'one', token: { mint: BONK, symbol: 'Bonk', name: 'Bonk' }, candidates: [] },
];

function renderTry() {
  window.history.replaceState(null, '', '/try');
  return render(<App />);
}

afterEach(() => {
  vi.useRealTimers();
});

describe('watchlist (visitor, browser only)', () => {
  it('A focuses the field; watching saves in this browser with a sound identity', async () => {
    installFakeApi({ 'GET /v1/tokens/search': searchOne });
    const user = userEvent.setup();
    renderTry();
    await user.keyboard('a');
    await settle();
    expect(document.activeElement).toBe(
      screen.getByLabelText('Watch a token (name or mint address)'),
    );
    await user.keyboard('bonk{Enter}');
    await settle();
    expect(spoken()).toBe('Watching Bonk.');
    expect(JSON.parse(window.localStorage.getItem('earshot.watchlist'))).toEqual([
      { mint: BONK, symbol: null, name: 'Bonk', imageUrl: null, soundId: 0 },
    ]);
    await user.click(screen.getByRole('button', { name: 'Stop watching Bonk' }));
    await settle();
    expect(spoken()).toBe('Stopped watching Bonk.');
  });

  it('fires a sound alert with a text announcement on a simulated threshold crossing', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { FakeAudioContext, created } = createFakeAudioContextClass();
    vi.stubGlobal('AudioContext', FakeAudioContext);
    window.localStorage.setItem(
      'earshot.watchlist',
      JSON.stringify([{ mint: BONK, symbol: 'Bonk', name: 'Bonk', soundId: 2 }]),
    );
    let price = 1;
    installFakeApi({
      'GET /v1/prices': () => [200, { prices: { [BONK]: { priceUsd: price, change24hPct: 0 } } }],
    });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderTry();
    await user.click(screen.getByLabelText('Sound alerts'));
    await settle();
    expect(spoken()).toBe('Alerts on.');
    price = 1.05;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30 * 1000);
    });
    await settle();
    expect(spoken()).toBe('Alert: Bonk up 5% in 1 minute.');
    expect(created[0].oscillators.length).toBe(3);
  });

  it('has no serious axe issues with watchlist and radio panels', async () => {
    window.localStorage.setItem(
      'earshot.watchlist',
      JSON.stringify([{ mint: BONK, symbol: 'Bonk', name: 'Bonk', soundId: 0 }]),
    );
    renderTry();
    await settle();
    const result = await axe.run(document.body, {
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(
      result.violations.filter((v) => ['critical', 'serious'].includes(v.impact)).map((v) => v.id),
    ).toEqual([]);
  });
});

describe('Market Radio', () => {
  it('R starts the radio on the Solana market and reports the mood', async () => {
    const { FakeAudioContext, created } = createFakeAudioContextClass();
    vi.stubGlobal('AudioContext', FakeAudioContext);
    installFakeApi({
      'GET /v1/market/movers': () => [
        200,
        { movers: [{ mint: BONK, symbol: 'Bonk', name: 'Bonk', change: { h1: 12 } }] },
      ],
    });
    const user = userEvent.setup();
    renderTry();
    await user.click(screen.getByLabelText('Solana market (trending tokens)'));
    await user.keyboard('r');
    await settle();
    expect(spoken()).toBe('Market Radio on, following the Solana market.');
    expect(
      screen.getByRole('button', { name: 'Market Radio (R)' }).getAttribute('aria-pressed'),
    ).toBe('true');
    expect(screen.getByText('The radio sounds very busy.')).toBeTruthy();
    expect(created[0].oscillators.length).toBe(2);
    await user.keyboard('r');
    await settle();
    expect(spoken()).toBe('Market Radio off.');
  });

  it('explains when wallet mode has nothing to follow', async () => {
    const user = userEvent.setup();
    renderTry();
    await user.keyboard('r');
    await settle();
    expect(spoken()).toContain('Nothing to follow in wallet mode yet');
  });
});
