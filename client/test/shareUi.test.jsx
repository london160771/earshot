import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App.jsx';
import { installFakeApi } from './fakeApi.js';
import fixture from './fixtures/ohlcv-week.json';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const settle = (ms = 80) => act(() => new Promise((r) => setTimeout(r, ms)));

function installApi() {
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
    [`GET /v1/chart/${BONK}`]: () => [
      200,
      { mint: BONK, range: 'week', source: 'pool', points: fixture.points },
    ],
  });
}

function captureDownloads() {
  const saved = [];
  URL.createObjectURL = (blob) => {
    saved.push({ blob });
    return `blob:${saved.length}`;
  };
  URL.revokeObjectURL = () => {};
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function () {
    saved.at(-1).fileName = this.download;
  });
  return { saved, click };
}

async function playBonk(user) {
  window.history.replaceState(null, '', '/try');
  render(<App />);
  await user.type(screen.getByLabelText('Token (name or mint address)'), 'bonk');
  await user.click(screen.getByRole('button', { name: 'Play chart' }));
  await settle();
}

describe('Share the sound (F11)', () => {
  afterEach(() => {
    delete URL.createObjectURL;
    delete URL.revokeObjectURL;
  });

  it('asks for a chart first when nothing has played', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/try');
    render(<App />);
    await user.type(screen.getByLabelText('Say or type a command'), 'save the sound{Enter}');
    await settle();
    expect(screen.getByTestId('live-polite').textContent).toBe(
      'Play a chart first, then save its sound.',
    );
  });

  it('saves the played chart as a WAV file from the button and by voice', async () => {
    vi.stubGlobal('AudioContext', undefined);
    installApi();
    const { saved } = captureDownloads();
    const user = userEvent.setup();
    await playBonk(user);
    await user.click(screen.getByRole('button', { name: 'Save sound (WAV)' }));
    await settle();
    expect(saved[0].fileName).toBe('earshot-bonk-week.wav');
    expect(saved[0].blob.type).toBe('audio/wav');
    expect(saved[0].blob.size).toBeGreaterThan(44);
    expect(screen.getByTestId('live-polite').textContent).toBe(
      'Saved the Bonk sound as earshot-bonk-week.wav.',
    );
    await user.type(screen.getByLabelText('Say or type a command'), 'share the sound{Enter}');
    await settle();
    expect(saved).toHaveLength(2);
  });

  it('says so when the browser cannot draw the cover card', async () => {
    vi.stubGlobal('AudioContext', undefined);
    installApi();
    captureDownloads();
    const user = userEvent.setup();
    await playBonk(user);
    await user.click(screen.getByRole('button', { name: 'Save cover card (PNG)' }));
    await settle();
    expect(screen.getByTestId('live-assertive').textContent).toBe(
      'This browser cannot draw the cover card. The sound file still works.',
    );
  });
});
