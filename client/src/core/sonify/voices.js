export const NOTE_ENVELOPE = Object.freeze({
  attackS: 0.01,
  silent: 0.0001,
  stopPaddingS: 0.05,
});

export const VOICES = Object.freeze({
  tone: { type: 'sine', volume: 0.25 },
  'ding-high': { type: 'triangle', volume: 0.35 },
  'ding-low': { type: 'triangle', volume: 0.45 },
});
