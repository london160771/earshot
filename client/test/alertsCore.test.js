import { describe, expect, it } from 'vitest';
import { buildAlertText } from '../src/core/alerts/alertText.js';
import { ALERT_DEFAULTS, detectMoves } from '../src/core/alerts/moveDetector.js';
import { RADIO, intensity, overallIntensity, radioMix } from '../src/core/radio/radioMix.js';
import { walletRadioTokens } from '../src/core/radio/walletTokens.js';
import { SOUND_IDENTITIES, nextFreeSoundId, soundIdentity } from '../src/core/sound/identities.js';
import { createRadio } from '../src/audio/radioEngine.js';
import { playAlert } from '../src/audio/alertSounds.js';
import { createFakeAudioContextClass } from './fakeAudio.js';

const MIN = 60 * 1000;
const opts = (now) => ({ now, thresholdPct: 3, windowMs: ALERT_DEFAULTS.windowMs });

describe('move detector (FR-ALR-001)', () => {
  it('fires a rising alert when a token crosses +3% within 15 minutes', () => {
    let { history, alerts } = detectMoves({}, [{ mint: 'A', priceUsd: 100 }], opts(0));
    expect(alerts).toEqual([]);
    ({ history, alerts } = detectMoves(history, [{ mint: 'A', priceUsd: 101 }], opts(5 * MIN)));
    expect(alerts).toEqual([]);
    ({ alerts } = detectMoves(history, [{ mint: 'A', priceUsd: 103.5 }], opts(10 * MIN)));
    expect(alerts).toEqual([
      { mint: 'A', direction: 'up', changePct: expect.closeTo(3.5, 9), sinceMs: 10 * MIN },
    ]);
  });

  it('fires a falling alert', () => {
    const first = detectMoves({}, [{ mint: 'A', priceUsd: 100 }], opts(0));
    const { alerts } = detectMoves(first.history, [{ mint: 'A', priceUsd: 96 }], opts(MIN));
    expect(alerts[0]).toMatchObject({ direction: 'down' });
    expect(alerts[0].changePct).toBeCloseTo(-4, 10);
  });

  it('ignores moves older than the window', () => {
    const first = detectMoves({}, [{ mint: 'A', priceUsd: 100 }], opts(0));
    const { alerts } = detectMoves(first.history, [{ mint: 'A', priceUsd: 110 }], opts(16 * MIN));
    expect(alerts).toEqual([]);
  });

  it('does not repeat the same alert right after firing', () => {
    let state = detectMoves({}, [{ mint: 'A', priceUsd: 100 }], opts(0)).history;
    state = detectMoves(state, [{ mint: 'A', priceUsd: 105 }], opts(MIN)).history;
    expect(detectMoves(state, [{ mint: 'A', priceUsd: 105.5 }], opts(2 * MIN)).alerts).toEqual([]);
  });

  it('never alerts on a missing price (fail closed)', () => {
    const first = detectMoves({}, [{ mint: 'A', priceUsd: 100 }], opts(0));
    expect(detectMoves(first.history, [{ mint: 'A', priceUsd: null }], opts(MIN)).alerts).toEqual(
      [],
    );
  });

  it('speaks the alert in plain words', () => {
    expect(buildAlertText('BONK', { direction: 'up', changePct: 3.21, sinceMs: 10 * MIN })).toBe(
      'Alert: BONK up 3.2% in 10 minutes.',
    );
  });
});

describe('sound identities', () => {
  it('gives every watched token a distinct timbre and pitch', () => {
    const keys = SOUND_IDENTITIES.map((s) => `${s.wave}:${s.midi}`);
    expect(new Set(keys).size).toBe(SOUND_IDENTITIES.length);
    expect(SOUND_IDENTITIES.length).toBe(16);
    expect(soundIdentity(16)).toEqual(soundIdentity(0));
  });

  it('picks the lowest free identity', () => {
    expect(nextFreeSoundId([0, 2])).toBe(1);
    expect(nextFreeSoundId(SOUND_IDENTITIES.map((_, i) => i))).toBeNull();
  });
});

describe('radio mix (FR-RAD-001)', () => {
  it('is calm when flat and more intense when prices move', () => {
    const [flat, moving] = radioMix([
      { key: 'a', soundId: 0, changePct: 0 },
      { key: 'b', soundId: 1, changePct: -8 },
    ]);
    expect(flat.gain).toBe(RADIO.baseGain);
    expect(flat.lfoHz).toBe(RADIO.calmLfoHz);
    expect(flat.detuneCents).toBe(0);
    expect(moving.gain).toBeGreaterThan(flat.gain);
    expect(moving.lfoHz).toBeGreaterThan(flat.lfoHz);
    expect(moving.detuneCents).toBeLessThan(0);
  });

  it('caps intensity and treats unknown change as calm', () => {
    expect(intensity(50)).toBe(1);
    expect(intensity(null)).toBe(0);
    expect(overallIntensity([{ changePct: 10 }, { changePct: 0 }])).toBe(0.5);
    expect(overallIntensity([])).toBe(0);
  });

  it('follows watchlist sounds first, then priced holdings', () => {
    const tokens = walletRadioTokens(
      [{ mint: 'W', soundId: 0 }],
      [
        { mint: 'W', priceUsd: 1 },
        { mint: 'H', priceUsd: 2 },
        { mint: 'U', priceUsd: null },
      ],
    );
    expect(tokens).toEqual([
      { mint: 'W', soundId: 0 },
      { mint: 'H', soundId: 1 },
    ]);
  });
});

describe('audio effects', () => {
  it('radio adds and removes one voice per token', () => {
    const { FakeAudioContext } = createFakeAudioContextClass();
    const radio = createRadio(new FakeAudioContext());
    radio.update(
      radioMix([
        { key: 'a', soundId: 0, changePct: 1 },
        { key: 'b', soundId: 1, changePct: 2 },
      ]),
    );
    expect(radio.voiceCount()).toBe(2);
    radio.update(radioMix([{ key: 'b', soundId: 1, changePct: 5 }]));
    expect(radio.voiceCount()).toBe(1);
    radio.stop();
    expect(radio.voiceCount()).toBe(0);
  });

  it('plays identity + rising chime for up, identity + thud for down', () => {
    const { FakeAudioContext } = createFakeAudioContextClass();
    const up = new FakeAudioContext();
    playAlert(up, 3, 'up');
    expect(up.oscillators).toHaveLength(3);
    const down = new FakeAudioContext();
    playAlert(down, 3, 'down');
    expect(down.oscillators).toHaveLength(2);
  });
});
