import { describe, expect, it, vi } from 'vitest';
import { SPEECH_MODES } from '../src/core/speechModes.js';
import { createAnnouncer } from '../src/speech/announcer.js';

function fakeSynth() {
  const spoken = [];
  return {
    spoken,
    synth: { speak: vi.fn((u) => spoken.push(u)), cancel: vi.fn() },
    createUtterance: (text) => ({ text }),
  };
}

function setup(mode) {
  const state = { mode };
  const writes = [];
  const fake = fakeSynth();
  const announcer = createAnnouncer({
    getMode: () => state.mode,
    writeLiveRegion: (text, assertive) => writes.push({ text, assertive }),
    synth: fake.synth,
    createUtterance: fake.createUtterance,
  });
  return { state, writes, fake, announcer };
}

describe('announcer — screen reader mode (INV-6)', () => {
  it('writes to the live region and never touches speech synthesis', () => {
    const { writes, fake, announcer } = setup(SPEECH_MODES.SCREEN_READER);
    announcer.announce('Wallet has 3 tokens.');
    announcer.announce('Alert.', { assertive: true });
    announcer.stop();
    expect(writes).toEqual([
      { text: 'Wallet has 3 tokens.', assertive: false },
      { text: 'Alert.', assertive: true },
    ]);
    expect(fake.synth.speak).not.toHaveBeenCalled();
    expect(fake.synth.cancel).not.toHaveBeenCalled();
  });
});

describe('announcer — built-in voice mode', () => {
  it('speaks one message at a time, in order (no overlap)', () => {
    const { writes, fake, announcer } = setup(SPEECH_MODES.VOICE);
    announcer.announce('one');
    announcer.announce('two');
    announcer.announce('three');
    expect(fake.spoken.map((u) => u.text)).toEqual(['one']);
    fake.spoken[0].onend();
    expect(fake.spoken.map((u) => u.text)).toEqual(['one', 'two']);
    fake.spoken[1].onerror();
    expect(fake.spoken.map((u) => u.text)).toEqual(['one', 'two', 'three']);
    expect(writes).toEqual([]);
  });

  it('stop clears the queue and cancels speech', () => {
    const { fake, announcer } = setup(SPEECH_MODES.VOICE);
    announcer.announce('one');
    announcer.announce('two');
    announcer.stop();
    expect(fake.synth.cancel).toHaveBeenCalledTimes(1);
    announcer.announce('three');
    expect(fake.spoken.map((u) => u.text)).toEqual(['one', 'three']);
  });

  it('follows a mode switch to screen reader mode immediately', () => {
    const { state, writes, fake, announcer } = setup(SPEECH_MODES.VOICE);
    state.mode = SPEECH_MODES.SCREEN_READER;
    announcer.announce('quiet now');
    expect(fake.synth.speak).not.toHaveBeenCalled();
    expect(writes).toEqual([{ text: 'quiet now', assertive: false }]);
  });

  it('falls back to the live region when the browser has no speech synthesis', () => {
    const writes = [];
    const announcer = createAnnouncer({
      getMode: () => SPEECH_MODES.VOICE,
      writeLiveRegion: (text) => writes.push(text),
    });
    announcer.announce('hello');
    expect(writes).toEqual(['hello']);
  });
});
