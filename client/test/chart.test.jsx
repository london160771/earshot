import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../src/App.jsx';
import { playMelody } from '../src/audio/melodyPlayer.js';
import { sonify } from '../src/core/sonify/sonify.js';
import { createFakeAudioContextClass } from './fakeAudio.js';
import { installFakeApi } from './fakeApi.js';
import fixture from './fixtures/ohlcv-week.json';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const OTHER = 'DNm9EGAXRHiWL4J1e4xm11s4cTXm2NZwXZHMNcBwtZGv';
const SHORT_POINTS = fixture.points.slice(0, 3);
const settle = (ms = 80) => act(() => new Promise((r) => setTimeout(r, ms)));

function chartRoute(mint, points = SHORT_POINTS) {
  return {
    [`GET /v1/chart/${mint}`]: () => [200, { mint, range: 'week', source: 'pool', points }],
  };
}

function renderTry() {
  window.history.replaceState(null, '', '/try');
  return render(<App />);
}

describe('melody player', () => {
  it('schedules one oscillator per note and can stop early', async () => {
    const { FakeAudioContext } = createFakeAudioContextClass();
    const context = new FakeAudioContext();
    const melody = sonify(fixture.points);
    const handle = playMelody(context, melody);
    expect(context.oscillators).toHaveLength(melody.notes.length);
    handle.stop();
    expect(await handle.done).toBe('stopped');
    expect(context.oscillators.every((o) => o.stoppedAt !== undefined)).toBe(true);
  });
});

describe('Hear a chart (F3)', () => {
  it('C focuses the token field and explains what to do', async () => {
    const user = userEvent.setup();
    renderTry();
    await user.keyboard('c');
    await settle();
    expect(document.activeElement).toBe(screen.getByLabelText('Token (name or mint address)'));
    expect(screen.getByTestId('live-polite').textContent).toContain('Type a token');
  });

  it('plays the melody, then speaks the summary with name and range', async () => {
    const { FakeAudioContext, created } = createFakeAudioContextClass();
    vi.stubGlobal('AudioContext', FakeAudioContext);
    installFakeApi({
      'GET /v1/tokens/search': () => [
        200,
        {
          query: 'bonk',
          status: 'one',
          token: { mint: BONK, symbol: 'Bonk', name: 'Bonk' },
          candidates: [],
        },
      ],
      ...chartRoute(BONK),
    });
    const user = userEvent.setup();
    renderTry();
    await user.type(screen.getByLabelText('Token (name or mint address)'), 'bonk');
    await user.click(screen.getByRole('button', { name: 'Play chart' }));
    await settle();
    expect(created[0].oscillators.length).toBe(5);
    expect(screen.getByText('Playing…')).toBeTruthy();
    await settle(1300);
    expect(screen.getByTestId('live-polite').textContent).toMatch(
      /^Bonk, week\. Down \d+(\.\d)?% this week\. Highest on/,
    );
  });

  it('reads the options when several tokens share a name, then plays the chosen one (INV-9)', async () => {
    vi.stubGlobal('AudioContext', undefined);
    const api = installFakeApi({
      'GET /v1/tokens/search': () => [
        200,
        {
          query: 'cat',
          status: 'many',
          token: null,
          candidates: [
            { mint: BONK, symbol: 'CAT', name: 'Cat one', liquidityUsd: 50000 },
            { mint: OTHER, symbol: 'CAT', name: 'Cat two', liquidityUsd: 40000 },
          ],
        },
      ],
      ...chartRoute(OTHER),
    });
    const user = userEvent.setup();
    renderTry();
    await user.type(screen.getByLabelText('Token (name or mint address)'), 'cat');
    await user.click(screen.getByRole('button', { name: 'Play chart' }));
    await settle();
    expect(screen.getByTestId('live-polite').textContent).toBe(
      'I found 2 tokens called cat: 1, Cat one, about $50,000 in trading pools; 2, Cat two, about $40,000 in trading pools. Choose one.',
    );
    expect(api.calls.some((c) => c.path.startsWith('/v1/chart'))).toBe(false);
    await user.click(screen.getByRole('button', { name: /Cat two/ }));
    await settle();
    expect(api.calls.some((c) => c.path === `/v1/chart/${OTHER}`)).toBe(true);
    expect(screen.getByTestId('live-polite').textContent).toMatch(
      /^Sound is not available in this browser, so here is the summary\. CAT, week\./,
    );
  });

  it('compares two tokens', async () => {
    vi.stubGlobal('AudioContext', undefined);
    installFakeApi({
      'GET /v1/tokens/search': () => [
        200,
        { status: 'one', token: { mint: BONK, symbol: 'SOL', name: 'Solana' }, candidates: [] },
      ],
      ...chartRoute(BONK, fixture.points),
    });
    const user = userEvent.setup();
    renderTry();
    await user.type(screen.getByLabelText('Token (name or mint address)'), 'sol');
    await user.type(screen.getByLabelText('Compare with (optional)'), 'sol');
    await user.click(screen.getByRole('button', { name: 'Play chart' }));
    await settle();
    expect(screen.getByTestId('live-polite').textContent).toContain('SOL and SOL moved the same.');
  });

  it('announces chart_unavailable plainly', async () => {
    vi.stubGlobal('AudioContext', undefined);
    installFakeApi({
      'GET /v1/tokens/search': () => [
        200,
        { status: 'one', token: { mint: BONK, symbol: 'Bonk', name: 'Bonk' }, candidates: [] },
      ],
      [`GET /v1/chart/${BONK}`]: () => [
        404,
        {
          code: 'chart_unavailable',
          message: 'There is no chart data for this token and time range.',
          retryable: false,
          nextAction: 'Try another time range.',
        },
      ],
    });
    const user = userEvent.setup();
    renderTry();
    await user.type(screen.getByLabelText('Token (name or mint address)'), 'bonk');
    await user.click(screen.getByRole('button', { name: 'Play chart' }));
    await settle();
    expect(screen.getByTestId('live-assertive').textContent).toBe(
      'There is no chart data for this token and time range. Try another time range.',
    );
  });

  it('has no serious axe issues on the chart panel', async () => {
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
