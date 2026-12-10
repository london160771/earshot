import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App.jsx';
import {
  describePool,
  freshPools,
  radarAnnouncement,
  speakAge,
} from '../src/core/newPools/poolText.js';
import { installFakeApi } from './fakeApi.js';

const NOW = Date.parse('2026-12-10T18:00:00Z');
const pool = (id, minutesAgo, liquidityUsd = 1317.85) => ({
  pool: id,
  mint: `${id}mint`,
  symbol: id,
  name: `${id} Token`,
  quoteSymbol: 'SOL',
  liquidityUsd,
  createdAt: new Date(NOW - minutesAgo * 60 * 1000).toISOString(),
  dex: 'pump-fun',
});
const settle = () => act(() => new Promise((r) => setTimeout(r, 80)));

describe('New pool radar text (F13)', () => {
  it('says name, pair, liquidity and age', () => {
    expect(describePool(pool('CTO', 2), NOW)).toBe(
      'CTO, CTO Token, paired with SOL. Liquidity $1,318. 2 minutes old.',
    );
    expect(describePool(pool('X', 0, null), NOW)).toBe(
      'X, X Token, paired with SOL. Liquidity unknown. Less than a minute old.',
    );
    expect(speakAge(new Date(NOW - 125 * 60 * 1000).toISOString(), NOW)).toBe('2 hours old');
  });

  it('speaks at most three pools and counts the rest', () => {
    const text = radarAnnouncement(
      [1, 2, 3, 4, 5].map((n) => pool(`P${n}`, n)),
      NOW,
    );
    expect(text.match(/New pool:/g)).toHaveLength(3);
    expect(text).toContain('And 2 more new pools.');
    expect(text.endsWith('Data by CoinGecko.')).toBe(true);
    expect(radarAnnouncement([], NOW)).toBe('No new Solana pools right now.');
  });

  it('keeps only pools not heard before', () => {
    expect(freshPools([pool('A', 1), pool('B', 2)], new Set(['A'])).map((p) => p.pool)).toEqual([
      'B',
    ]);
  });
});

describe('New pool radar in the app (F13)', () => {
  it('turns on with a risk warning, reads new pools and offers no buy button', async () => {
    installFakeApi({ 'GET /v1/market/new-pools': () => [200, { pools: [pool('CTO', 2)] }] });
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/try');
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'New pool radar' }));
    await settle();
    const said = screen.getByTestId('live-polite').textContent;
    expect(said).toMatch(/^New pool radar on\. New pools are very risky/);
    expect(said).toContain('New pool: CTO, CTO Token, paired with SOL.');
    expect(
      screen.getByRole('button', { name: 'New pool radar' }).getAttribute('aria-pressed'),
    ).toBe('true');
    const list = screen.getByRole('list', { name: 'Newest Solana pools' });
    expect(list.textContent).toContain('CTO, CTO Token, paired with SOL');
    expect(list.querySelector('button, a')).toBeNull();
    await user.type(screen.getByLabelText('Say or type a command'), 'pool radar off{Enter}');
    await settle();
    expect(screen.getByTestId('live-polite').textContent).toBe('New pool radar off.');
  });

  it('fails closed when the provider is down', async () => {
    installFakeApi({
      'GET /v1/market/new-pools': () => [
        503,
        {
          code: 'provider_unavailable',
          message: 'Market data is unavailable.',
          retryable: true,
          nextAction: 'Try again in a moment.',
        },
      ],
    });
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/try');
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Read newest pools' }));
    await settle();
    expect(screen.getByTestId('live-assertive').textContent).toContain('unavailable');
  });
});
