export const SPEECH_MODES = Object.freeze({
  SCREEN_READER: 'screen-reader',
  VOICE: 'voice',
});

export const DEFAULT_SPEECH_MODE = SPEECH_MODES.SCREEN_READER;

export function normalizeSpeechMode(value) {
  return Object.values(SPEECH_MODES).includes(value) ? value : DEFAULT_SPEECH_MODE;
}
